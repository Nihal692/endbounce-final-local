import React, { useEffect, useRef } from "react";
import anime from "animejs";

const FeatureCard = ({ title, creditsUsed, onClick }) => {
  const cardRef = useRef(null);

  useEffect(() => {
    anime({
      targets: cardRef.current,
      opacity: [0, 1],
      scale: [0.8, 1],
      duration: 800,
      easing: "easeOutExpo",
    });
  }, []);

  return (
    <div
      ref={cardRef}
      className="cursor-pointer bg-white rounded-2xl shadow-md hover:shadow-xl transition duration-300 p-6 text-center"
      onClick={onClick}
    >
      <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
      <p className="text-sm mt-2 text-gray-600">Credits: {creditsUsed}</p>
    </div>
  );
};

export default FeatureCard;
