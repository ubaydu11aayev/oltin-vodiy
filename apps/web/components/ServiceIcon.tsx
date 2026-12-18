const paths: Record<string, string> = {
  terapevt: 'M6 3v6a5 5 0 0 0 10 0V3M6 3H4M16 3h2M11 14v2a5 5 0 0 0 10 0v-2M21 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  kardiolog: 'M12 20S3 14.500 3 8.500A4.500 4.500 0 0 1 12 6.500a4.500 4.500 0 0 1 9 2C21 14.500 12 20 12 20zM4 12h4l2-3 3 6 2-3h5',
  nevrolog: 'M12 4.500A3 3 0 0 0 6.500 6 3.500 3.500 0 0 0 4 11a3.500 3.500 0 0 0 1.500 6A3.300 3.300 0 0 0 12 18.500zM12 4.500A3 3 0 0 1 17.500 6 3.500 3.500 0 0 1 20 11a3.500 3.500 0 0 1-1.500 6A3.300 3.300 0 0 1 12 18.500zM8 10c1.500 0 2 1 2 2M16 10c-1.500 0-2 1-2 2',
  pediatr: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 5c0-2 2.500-2.500 3-1M9 12v.5M15 12v.5M9 16c1.500 1.800 4.500 1.800 6 0',
  ginekolog: 'M12 14.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM12 14.500V22M8.500 18.500h7',
  lor: 'M6 9.500a6 6 0 0 1 12 0c0 4-4 5-4 8.500a3.200 3.200 0 0 1-6.200 1M9.500 10a2.500 2.500 0 0 1 5 0c0 1.500-1.500 2-1.500 3.500',
  uzi: 'M3 4h18v12H3zM9 20h6M12 16v4M6 10h2.500l1.500-3 2.500 6 1.500-3H18',
  laboratoriya: 'M9 3h6M10 3v6.500L5 18.500A1.700 1.700 0 0 0 6.500 21h11a1.700 1.700 0 0 0 1.500-2.500L14 9.500V3M7.500 15h9',
};

export function ServiceIcon({ code }: { code: string }) {
  return (
    <svg className="service-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[code] ?? 'M12 5v14M5 12h14'} />
    </svg>
  );
}
