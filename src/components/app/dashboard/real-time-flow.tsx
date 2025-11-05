'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { useFirestore } from '@/firebase';

export default function RealTimeFlow() {
  const [flow, setFlow] = useState(0);
  const firestore = useFirestore();

  useEffect(() => {
    if (!firestore) return;

    const readingsCol = collection(firestore, 'flowReadings');
    const q = query(readingsCol, orderBy('timestamp', 'desc'), limit(1));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const latestReading = snapshot.docs[0].data();
        setFlow(latestReading.flowRate);
      }
    }, (error) => {
      console.error("Error fetching real-time flow:", error);
      // You could potentially emit a global error here too
    });

    return () => unsubscribe();
  }, [firestore]);

  return (
    <div className="flex items-baseline gap-2">
      <span className="text-6xl font-bold tracking-tighter tabular-nums">
        {flow.toFixed(2)}
      </span>
      <span className="text-2xl text-blue-100">LPM</span>
    </div>
  );
}
