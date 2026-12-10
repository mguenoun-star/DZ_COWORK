import React from 'react'

function App() {
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-600 text-white p-6">
        <h1 className="text-3xl font-bold">DZ-Cowork</h1>
        <p className="text-sm">Réservation de Salles de Travail & Espaces d'Étude</p>
      </header>
      <main className="container mx-auto p-6">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-semibold mb-4">Bienvenue sur DZ-Cowork</h2>
          <p className="text-gray-700">
            Application de réservation de salles de coworking et boxes de révision universitaires.
          </p>
        </div>
      </main>
    </div>
  )
}

export default App
