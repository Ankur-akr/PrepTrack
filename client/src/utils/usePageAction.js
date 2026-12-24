import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Consume each shortcut once, including repeated actions on the current page.
export default function usePageAction(onAdd, searchRef) {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const action = params.get('action');
    if (action === 'add') onAdd();
    else if (action === 'search' && searchRef) {
      searchRef.current?.focus();
      searchRef.current?.select();
    } else return;
    params.delete('action');
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  }, [location, navigate, onAdd, searchRef]);
}
