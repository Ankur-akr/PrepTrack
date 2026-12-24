import { useEffect, useState } from 'react';

export default function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const tomorrow = new Date(today);
    tomorrow.setHours(24, 0, 0, 0);
    const timer = setTimeout(() => setToday(new Date()), Math.max(0, tomorrow - Date.now()));
    return () => clearTimeout(timer);
  }, [today]);
  return today;
}
