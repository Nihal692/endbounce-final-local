import React from 'react';
import { useCredit } from '../../context/CreditContext';

const CreditInfo = () => {
  const { credits, isLoading } = useCredit();

  if (isLoading) return <div className="text-gray-500">Loading credits...</div>;

  return (
    <div className="bg-white rounded-xl shadow-md p-4 w-full max-w-sm">
      <h2 className="text-xl font-semibold mb-2">Your Credits</h2>
      <div className="text-gray-700">
        <p><strong>Total:</strong> {credits.total}</p>
        <p><strong>Used:</strong> {credits.used}</p>
        <p><strong>Remaining:</strong> {credits.remaining}</p>
      </div>
    </div>
  );
};

export default CreditInfo;
