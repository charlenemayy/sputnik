import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function MyPlaylists() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    playlist_name: '',
    apple_link: '',
    spotify_link: '',
    tagNames: '',
  })

  async function loadPlaylists() {
    if (!user) return
    const { data, error: err } = await supabase
      .from('playlists')
      .select(`
        id,
        playlist_name,
        apple_link,
        spotify_link,
        created_at,
        playlist_tags ( tag_id, tags ( id, name ) )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (err) {
      setError(err.message)
      setPlaylists([])
    } else {
      setPlaylists(data ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true })
      return
    }
    if (!user) return
    setLoading(true)
    loadPlaylists()
  }, [user, authLoading, navigate])

  async function handleSave(e) {
    e.preventDefault()
    if (!user) return
    const { playlist_name, apple_link, spotify_link, tagNames } = form
    const tagList = tagNames
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    if (editing) {
      const { error: updateErr } = await supabase
        .from('playlists')
        .update({
          playlist_name: playlist_name || null,
          apple_link: apple_link || null,
          spotify_link: spotify_link || null,
        })
        .eq('id', editing.id)
        .eq('user_id', user.id)
      if (updateErr) {
        setError(updateErr.message)
        return
      }
      await syncTags(editing.id, tagList)
      await loadPlaylists()
      setEditing(null)
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from('playlists')
        .insert({
          user_id: user.id,
          playlist_name: playlist_name || 'Untitled',
          apple_link: apple_link || null,
          spotify_link: spotify_link || null,
        })
        .select('id')
        .single()
      if (insertErr) {
        setError(insertErr.message)
        return
      }
      if (inserted) await syncTags(inserted.id, tagList)
      await loadPlaylists()
      setForm({ playlist_name: '', apple_link: '', spotify_link: '', tagNames: '' })
    }
    setError(null)
  }

  async function syncTags(playlistId, tagNames) {
    await supabase.from('playlist_tags').delete().eq('playlist_id', playlistId)
    for (const name of tagNames) {
      let { data: tag } = await supabase
        .from('tags')
        .select('id')
        .eq('name', name)
        .maybeSingle()
      if (!tag?.id) {
        const { data: newTag } = await supabase
          .from('tags')
          .insert({ name, created_by: user.id })
          .select('id')
          .single()
        tag = newTag
      }
      if (tag?.id) {
        await supabase
          .from('playlist_tags')
          .insert({ playlist_id: playlistId, tag_id: tag.id })
      }
    }
  }

  async function handleDelete(id) {
    if (!user || !confirm('Delete this playlist?')) return
    const { error: err } = await supabase
      .from('playlists')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    if (!err) setPlaylists((prev) => prev.filter((p) => p.id !== id))
    else setError(err.message)
  }

  function startEdit(p) {
    setEditing(p)
    setForm({
      playlist_name: p.playlist_name ?? '',
      apple_link: p.apple_link ?? '',
      spotify_link: p.spotify_link ?? '',
      tagNames: (p.playlist_tags ?? [])
        .map((pt) => pt.tags?.name)
        .filter(Boolean)
        .join(', '),
    })
  }

  if (authLoading || (!user && !loading)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-slate-500">
        Loading…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-slate-800">
        My Playlists
      </h1>

      <form
        onSubmit={handleSave}
        className="mb-8 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
      >
        <h2 className="mb-3 font-medium text-slate-700">
          {editing ? 'Edit playlist' : 'Add playlist'}
        </h2>
        <div className="flex flex-col gap-3">
          <input
            type="text"
            value={form.playlist_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, playlist_name: e.target.value }))
            }
            placeholder="Playlist name"
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
          <input
            type="url"
            value={form.apple_link}
            onChange={(e) =>
              setForm((f) => ({ ...f, apple_link: e.target.value }))
            }
            placeholder="Apple Music link"
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
          <input
            type="url"
            value={form.spotify_link}
            onChange={(e) =>
              setForm((f) => ({ ...f, spotify_link: e.target.value }))
            }
            placeholder="Spotify link"
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
          <input
            type="text"
            value={form.tagNames}
            onChange={(e) =>
              setForm((f) => ({ ...f, tagNames: e.target.value }))
            }
            placeholder="Tags (comma-separated)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            {editing ? 'Save' : 'Add'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setForm({
                  playlist_name: '',
                  apple_link: '',
                  spotify_link: '',
                  tagNames: '',
                })
              }}
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-700 hover:bg-slate-200"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="mb-4 text-sm text-red-600">{error}</p>
      )}

      {loading ? (
        <p className="text-slate-500">Loading your playlists…</p>
      ) : (
        <ul className="space-y-4">
          {playlists.length === 0 ? (
            <li className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">
              No playlists yet. Add one above.
            </li>
          ) : (
            playlists.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <h3 className="font-medium text-slate-800">{p.playlist_name}</h3>
                  <div className="flex gap-2 text-sm text-slate-500">
                    {p.apple_link && (
                      <a
                        href={p.apple_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-slate-700"
                      >
                        Apple
                      </a>
                    )}
                    {p.spotify_link && (
                      <a
                        href={p.spotify_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-slate-700"
                      >
                        Spotify
                      </a>
                    )}
                  </div>
                  {p.playlist_tags?.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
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
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="rounded bg-slate-100 px-3 py-1 text-sm text-slate-700 hover:bg-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="rounded bg-red-50 px-3 py-1 text-sm text-red-600 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
