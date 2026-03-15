import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Home() {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const { data, error: err } = await supabase
        .from('playlists')
        .select(`
          id,
          playlist_name,
          apple_link,
          spotify_link,
          created_at,
          profiles ( username ),
          playlist_tags ( tags ( name ) )
        `)
        .order('created_at', { ascending: false })
      if (err) {
        setError(err.message)
        setPlaylists([])
      } else {
        setPlaylists(data ?? [])
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-slate-500">
        Loading playlists…
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-red-600">
        {error}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-slate-800">
        Browse playlists
      </h1>
      <ul className="space-y-4">
        {playlists.length === 0 ? (
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">
            No playlists yet. Sign in and add one!
          </li>
        ) : (
          playlists.map((p) => (
            <li
              key={p.id}
              className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-medium text-slate-800">{p.playlist_name}</h2>
                  <p className="text-sm text-slate-500">
                    {p.profiles?.username ?? 'Anonymous'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.apple_link && (
                    <a
                      href={p.apple_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-slate-600 underline hover:text-slate-800"
                    >
                      Apple Music
                    </a>
                  )}
                  {p.spotify_link && (
                    <a
                      href={p.spotify_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-slate-600 underline hover:text-slate-800"
                    >
                      Spotify
                    </a>
                  )}
                </div>
              </div>
              {p.playlist_tags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.playlist_tags.map((pt) => (
                    <span
                      key={pt.tags?.id ?? pt.tag_id}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                    >
                      {pt.tags?.name ?? ''}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
