export function BookStackIllustration({ className = 'w-20 h-20' }) {
  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle shadow */}
      <ellipse cx="60" cy="96" rx="42" ry="7" fill="#E3E7F3" />

      {/* Bottom book - Indigo/Slate */}
      <path d="M18 76L62 60L102 74L58 90L18 76Z" fill="#465692" />
      <path d="M18 76L58 90V96L18 82V76Z" fill="#354275" />
      <path d="M58 90L102 74V80L58 96V90Z" fill="#DCE2F2" />
      <path d="M22 76L62 62L96 74L58 88L22 76Z" fill="#5869AA" />

      {/* Middle book - Coral/Rose */}
      <path d="M22 60L64 45L100 58L58 73L22 60Z" fill="#B64B68" />
      <path d="M22 60L58 73V79L22 66V60Z" fill="#923751" />
      <path d="M58 73L100 58V64L58 79V73Z" fill="#F4E3E8" />
      <path d="M26 60L64 47L94 58L58 71L26 60Z" fill="#CF5E7B" />

      {/* Top book - Royal Blue */}
      <path d="M26 44L66 30L98 42L58 56L26 44Z" fill="#5A6FC2" />
      <path d="M26 44L58 56V62L26 50V44Z" fill="#4558A3" />
      <path d="M58 56L98 42V48L58 62V56Z" fill="#E9EDF9" />
      <path d="M30 44L66 32L92 42L58 54L30 44Z" fill="#6F84D6" />

      {/* Bookmark ribbon */}
      <path d="M72 48L78 46V63L75 60L72 63V48Z" fill="#F2B84B" />

      {/* Floating sparkle */}
      <circle cx="96" cy="28" r="3" fill="#CBD5F5" />
      <circle cx="24" cy="34" r="2.2" fill="#F3C6D1" />
    </svg>
  );
}
