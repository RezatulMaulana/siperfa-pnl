type BrandMarkProps = {
  tone?: "dark" | "light";
  size?: "sm" | "md";
};

export function BrandEmblem({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const isLight = tone === "light";

  return (
    <span
      aria-hidden="true"
      className={`siperfa-emblem siperfa-emblem--${tone}`}
    >
      <svg
        fill="none"
        height="22"
        viewBox="0 0 24 24"
        width="22"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 5.5C4 4.67157 4.67157 4 5.5 4H18.5C19.3284 4 20 4.67157 20 5.5V12.5C20 16.9183 16.4183 20.5 12 20.5C7.58172 20.5 4 16.9183 4 12.5V5.5Z"
          stroke={isLight ? "#F5F2E9" : "#12304A"}
          strokeWidth="1.75"
        />
        <path
          d="M8 10.25L12 7.5L16 10.25V15.5H8V10.25Z"
          fill={isLight ? "#159A9C" : "#12304A"}
        />
        <path
          d="M11 15.5V12.25H13V15.5"
          stroke={isLight ? "#12304A" : "#FFFFFF"}
          strokeWidth="1.4"
        />
        <rect
          fill="#7D2638"
          height="2"
          rx="0.5"
          width="10"
          x="7"
          y="16.5"
        />
      </svg>
    </span>
  );
}

export function BrandWordmark({
  tone = "dark",
  size = "md",
}: BrandMarkProps) {
  return (
    <span className={`siperfa-brand siperfa-brand--${tone} siperfa-brand--${size}`}>
      <BrandEmblem tone={tone} />
      <span className="siperfa-brand__copy">
        <span className="siperfa-brand__title">
          SIPERFA<span className="siperfa-brand__accent">-PNL</span>
        </span>
        <span className="siperfa-brand__subtitle">
          Politeknik Negeri Lhokseumawe
        </span>
      </span>
    </span>
  );
}
