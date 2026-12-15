import type { SVGProps } from 'react';

export const VincoMark = (props: SVGProps<SVGSVGElement>) => (
  <svg
    role="img"
    aria-label="Vinco"
    width="1em"
    height="1em"
    viewBox="0 0 100 100"
    fill="var(--affine-brand-color)"
    {...props}
  >
    <path d="M15 29h24l8 20-12 27zM39 79l22-51 25-8-25 59z" />
  </svg>
);

export const VincoLogo = () => (
  <span style={{ display: 'inline-flex', alignItems: 'center' }}>
    <VincoMark width={32} height={32} />
    <span
      aria-hidden="true"
      style={{
        width: 77,
        height: 32,
        backgroundColor: 'currentColor',
        mask: 'url(/imgs/affine-text-logo.png) center / contain no-repeat',
      }}
    />
  </span>
);
