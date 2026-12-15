import { VincoMark } from '../brand';

export const PaperIllustration = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 670 380" aria-hidden="true">
    <g transform="rotate(12 390 200)">
      <rect
        x="270"
        y="46"
        width="225"
        height="284"
        fill="var(--affine-brand-color)"
      />
      <path d="M445 46v80l16-13 16 13V46" fill="#211f1b" />
    </g>
    <g transform="rotate(-9 290 190)">
      <path
        d="M173 47h222v240l-48 48H173Z"
        fill="#fffaf0"
        stroke="#211f1b"
        strokeWidth="2"
      />
      <path
        d="M347 335v-48h48"
        fill="#f6c9b3"
        stroke="#211f1b"
        strokeWidth="2"
      />
      <VincoMark x="190" y="69" width="96" height="96" />
      <path
        d="M205 186h156m-156 18h156m-156 18h113m-113 36h156m-156 18h73"
        stroke="#211f1b"
        strokeWidth="4"
      />
    </g>
  </svg>
);
