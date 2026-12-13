export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-2xl bg-violet-glow/40 blur-lg" />
      <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width={size} height={size} className="relative rounded-2xl" />
    </div>
  );
}
