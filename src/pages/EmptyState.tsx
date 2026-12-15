import { MeterIllustration } from '../components/UseMeter';
import { sampleResources } from '../data/backup';
import { saveMany } from '../data/repo';
import { useUI } from '../ui/UIContext';

export function EmptyState() {
  const { openForm, toast } = useUI();
  return (
    <div className="empty">
      <h1>Everything you paid to learn, in one place</h1>
      <p className="mut">
        Add a course, book, app or subscription. Log time as you use it, and Vault shows how much of your money you've actually put to work.
      </p>
      <MeterIllustration />
      <div className="btnrow" style={{ justifyContent: 'center' }}>
        <button className="btn yellow" onClick={() => openForm()}>
          Add your first resource
        </button>
        <button
          className="btn"
          onClick={async () => {
            await saveMany(sampleResources());
            toast('Sample data added. Remove it any time under More.');
          }}
        >
          Try with sample data
        </button>
      </div>
    </div>
  );
}
