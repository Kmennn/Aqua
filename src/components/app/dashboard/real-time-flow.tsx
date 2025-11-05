'use client';

import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { useDatabase } from '@/firebase/provider';

export default function RealTimeFlow() {
  const [flow, setFlow] = useState(0);
  const database = useDatabase();

  useEffect(() => {
    if (!database) return;

    // The path in your Realtime Database.
    // Corrected to 'FlowSensor/FlowRate' based on your database structure.
    const flowRef = ref(database, 'FlowSensor/FlowRate');

    const unsubscribe = onValue(
      flowRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data !== null && typeof data === 'number') {
          setFlow(data);
        }
      },
      (error) => {
        console.error('Error fetching real-time flow from RTDB:', error);
      }
    );

    return () => unsubscribe();
  }, [database]);

  return (
    <div className="flex items-baseline gap-2">
      <span className="text-6xl font-bold tracking-tighter tabular-nums">
        {typeof flow === 'number' ? flow.toFixed(2) : '0.00'}
      </span>
      <span className="text-2xl text-blue-100">LPM</span>
    </div>
  );
}
