import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Navbar() {
  const { user, profile, loading, signOut } = useAuth()

  return (
    <nav className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-xl font-semibold text-slate-800">
          Sputnik
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="text-slate-600 hover:text-slate-900"
          >
            Browse
          </Link>
          {loading ? (
            <span className="text-sm text-slate-400">...</span>
          ) : user ? (
            <>
              <Link
                to="/my-playlists"
                className="text-slate-600 hover:text-slate-900"
              >
                My Playlists
              </Link>
              <span className="text-sm text-slate-500">
                {profile?.username ?? user.email}
              </span>
              <button
                type="button"
                onClick={signOut}
                className="rounded-md bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white hover:bg-slate-700"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}
