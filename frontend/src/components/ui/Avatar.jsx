export default function Avatar({ name = '', className = '' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-blue-600 font-semibold text-white ${className}`}
    >
      {initials || '?'}
    </div>
  );
}