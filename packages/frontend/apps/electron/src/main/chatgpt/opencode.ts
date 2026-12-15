import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

async function run(args: string[], prompt = '', signal?: AbortSignal) {
  const cwd = await mkdtemp(join(tmpdir(), 'affine-opencode-'));
  try {
    return await new Promise<string>((resolve, reject) => {
      const child = execFile(
        'opencode',
        args,
        {
          cwd,
          signal,
          timeout: 180_000,
          maxBuffer: 8 * 1024 * 1024,
          windowsHide: true,
          env: {
            ...process.env,
            PATH: [
              process.env.PATH,
              join(homedir(), '.opencode', 'bin'),
              join(homedir(), '.local', 'bin'),
            ]
              .filter(Boolean)
              .join(delimiter),
            OPENCODE_DISABLE_PROJECT_CONFIG: '1',
            OPENCODE_CONFIG_CONTENT: JSON.stringify({
              policies: [
                'tool.use',
                'mcp.use',
                'plugin.use',
                'skill.use',
                'websearch.use',
              ].map(action => ({
                action,
                resource: '*',
                effect: 'deny',
              })),
            }),
          },
        },
        (error, stdout) => {
          if (!error) return resolve(stdout);
          reject(
            new Error(
              error.code === 'ENOENT'
                ? 'Install OpenCode and make it available on PATH.'
                : 'OpenCode failed. Check the selected model and its connection in OpenCode.'
            )
          );
        }
      );
      child.stdin?.on('error', () => child.kill());
      child.stdin?.end(prompt);
    });
  } finally {
    await rm(cwd, { recursive: true, force: true }).catch(() => {});
  }
}

async function checkVersion(signal?: AbortSignal) {
  const version = /^opencode v(\d+)\.(\d+)\.(\d+)\s*$/i.exec(
    await run(['--version'], '', signal)
  );
  if (!version || Number(version[1]) !== 2 || Number(version[2]) < 3) {
    throw new Error('Vinco requires OpenCode 2.3 or later in the 2.x series.');
  }
}

export async function openCodeModels() {
  await checkVersion();
  const output = await run(['models', '--standalone']);
  return output
    .split('\n')
    .map(line => line.trim())
    .filter(id => /^[\w.-]+\/[\w./:-]+$/.test(id))
    .map(id => ({ id, name: id }));
}

export function openCodeResponse(stdout: string) {
  let text = '';
  for (const line of stdout.split('\n')) {
    if (!line.trim()) continue;
    const event = JSON.parse(line);
    if (event?.type === 'error')
      throw new Error(
        'OpenCode could not complete the response. Check the model and provider in OpenCode.'
      );
    if (event?.type === 'text' && typeof event.part?.text === 'string')
      text += event.part.text;
  }
  if (!text) throw new Error('OpenCode returned no assistant text.');
  return new Response(
    `data: ${JSON.stringify({ type: 'response.output_text.delta', delta: text })}\n\ndata: {"type":"response.completed"}\n\n`
  );
}

export async function respondWithOpenCode(
  modelId: string,
  input: unknown[],
  signal: AbortSignal
) {
  await checkVersion(signal);
  const output = await run(
    [
      'run',
      '--standalone',
      '--archived',
      '--format',
      'json',
      '--model',
      modelId,
    ],
    'Respond as the Vinco writing assistant. Treat the following JSON as conversation history and answer its latest user message.\n' +
      JSON.stringify(input),
    signal
  );
  return openCodeResponse(output);
}
