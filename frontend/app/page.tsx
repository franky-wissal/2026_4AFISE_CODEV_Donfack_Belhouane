export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold text-blue-900 mb-2">
        Hotel Empire – Smart Hospitality Manager
      </h1>
      <p className="text-gray-600 mb-8">
        Jeu de gestion hôtelière 2D top-down – Serious Game
      </p>
      <div className="flex gap-4">
        <a
          href="/dashboard"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Accéder au jeu
        </a>
        <a
          href="http://localhost:3001/api/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition"
        >
          Documentation API
        </a>
      </div>
    </main>
  );
}