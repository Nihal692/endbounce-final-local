import React, { useEffect } from 'react'
import anime from 'animejs'

export default function Home() {
  useEffect(() => {
    anime({
      targets: '.title',
      translateY: [-50, 0],
      opacity: [0, 1],
      duration: 1500,
      easing: 'easeOutExpo'
    })
  }, [])

  return (
    <div className="h-screen flex items-center justify-center bg-gray-900 text-white">
      <h1 className="title text-4xl font-bold">Welcome to Email Verifier Dashboard</h1>
    </div>
  )
}