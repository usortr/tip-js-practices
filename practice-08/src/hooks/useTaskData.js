import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const mutation = useRef(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; mutation.current?.abort(); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setStatus('loading');
    setError(null);
    Promise.resolve().then(() => api.loadInitialData(filters, { signal: controller.signal }))
      .then(value => { if (active) { setSnapshot(value); setStatus('ready'); } })
      .catch(reason => { if (active) { setError(reason); setStatus('error'); } });
    return () => { active = false; controller.abort(); };
  }, [api, filters.q, filters.completed, filters.priority, filters.categoryId, revision]);
  function refresh() { setRevision(value => value + 1); }
  async function mutate(operation) {
    if (!mounted.current || mutation.current) return false;
    const controller = new AbortController();
    mutation.current = controller;
    setPending(true);
    setMutationError(null);
    try {
      await operation({ signal: controller.signal });
      if (!mounted.current || controller.signal.aborted) return false;
      refresh();
      return true;
    } catch (reason) {
      if (mounted.current && !controller.signal.aborted) setMutationError(reason);
      return false;
    } finally {
      if (mutation.current === controller) mutation.current = null;
      if (mounted.current) setPending(false);
    }
  }
  return {
    snapshot, status, isLoading: status === 'loading', error, mutationError, pending, refresh,
    saveTask: (id, value) => mutate(options => id == null ? api.createTask(value, options) : api.updateTask(id, value, options)),
    toggleTask: task => mutate(options => api.setTaskCompleted(task.id, !task.completed, options)),
    deleteTask: id => mutate(options => api.deleteTask(id, options)),
    resetData: () => mutate(options => api.resetDemoData(options)),
  };
}
