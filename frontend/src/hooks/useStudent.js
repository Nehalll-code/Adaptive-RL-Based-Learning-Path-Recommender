/**
 * useStudent.js
 * -------------
 * Custom React hook that fetches and caches a student's dashboard data.
 * Handles loading, error, and refetch states.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useStudent(api, studentId)
 *
 * Returns:
 *   data     - the full dashboard response {name, topics, recent_sessions}
 *   loading  - true while fetching
 *   error    - error message string if fetch failed
 *   refetch  - call this to re-fetch (e.g. after quiz completes)
 */
import { useState, useEffect, useCallback } from "react"

export function useStudent(api, studentId) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetchData = useCallback(() => {
    if (!studentId) return
    setLoading(true)
    setError(null)
    fetch(`${api}/dashboard/${studentId}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status} — is the API running on port 8000?`)
        return r.json()
      })
      .then(d  => { setData(d);      setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [api, studentId])

  // Fetch on mount
  useEffect(() => { fetchData() }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}