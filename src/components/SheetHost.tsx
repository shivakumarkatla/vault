import { useResource, useSettings } from '../data/repo';
import { useUI } from '../ui/UIContext';
import { ResourceDetail } from './ResourceDetail';
import { ResourceForm } from './ResourceForm';

/** Bottom sheet for the detail view and the add/edit form. */
export function SheetHost() {
  const { sheet, closeSheet } = useUI();
  const { cur } = useSettings();
  const id = sheet?.kind === 'detail' ? sheet.id : sheet?.kind === 'form' ? sheet.id : undefined;
  const r = useResource(id);
  if (!sheet) return null;
  // A detail for a resource that no longer exists (deleted elsewhere) renders nothing until loaded.
  if (sheet.kind === 'detail' && !r) return null;

  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && closeSheet()}>
      <div className="panel" role="dialog" aria-modal="true">
        <div className="grab" />
        {sheet.kind === 'detail' && r ? (
          <ResourceDetail r={r} cur={cur} />
        ) : sheet.kind === 'form' && (!sheet.id || r) ? (
          <ResourceForm key={sheet.id ?? 'new'} existing={r} cur={cur} />
        ) : null}
      </div>
    </div>
  );
}
