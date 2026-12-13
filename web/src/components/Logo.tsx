export function Logo({ size = 36 }: { size?: number }) {
  return <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width={size} height={size} className="shrink-0 rounded-lg" />;
}
