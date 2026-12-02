import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const STORAGE_KEY = 'constructor_contractor_projects';
function readProjects() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error('Unable to read saved contractor projects', error);
    return [];
  }
}
const money = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

export default function ProjectManagementPage() {
  const [projects, setProjects] = useState(readProjects);
  const [draft, setDraft] = useState({ name: '', location: '', budget: '', status: 'Planning' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch (error) {
      console.error('Unable to save contractor projects', error);
      setMessage('Could not save projects in this browser.');
    }
  }, [projects]);

  function addProject(event) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setMessage('Enter a project name before saving.');
      return;
    }
    setProjects((current) => [{ ...draft, id: `${Date.now()}`, createdAt: new Date().toISOString() }, ...current]);
    setDraft({ name: '', location: '', budget: '', status: 'Planning' });
    setMessage('Project saved in this browser.');
  }

  return (
    <ContractorToolLayout eyebrow="LOCAL PROJECT WORKSPACE" title="Project Management" description="Keep a lightweight list of project briefs and track their planning status in this browser.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">PROJECT REGISTER</span><h2>Add a project</h2><p>Project records are saved locally on this device. They are not shared or synced across accounts.</p></div></div>
        <form className="planning-form-grid contractor-calculator-form" onSubmit={addProject}>
          <label>Project name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. North site residence" /></label>
          <label>Location<input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="City or site" /></label>
          <label>Target budget (₹)<input type="number" min="0" value={draft.budget} onChange={(event) => setDraft({ ...draft, budget: event.target.value })} placeholder="Optional" /></label>
          <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option>Planning</option><option>In progress</option><option>On hold</option><option>Completed</option></select></label>
          <button className="planning-add-button contractor-submit" type="submit"><Plus size={15} /> Save project</button>
        </form>
        {message && <p className="planning-status" role="status">{message}</p>}
        {projects.length ? <div className="contractor-project-list">{projects.map((project) => <article key={project.id}><div><span className="contractor-project-status">{project.status}</span><h3>{project.name}</h3><p>{project.location || 'Location not set'} · Budget {project.budget ? money(project.budget) : 'not set'}</p><small>Added {new Date(project.createdAt).toLocaleDateString()}</small></div><button className="contractor-remove-row" aria-label={`Delete ${project.name}`} onClick={() => setProjects((current) => current.filter((item) => item.id !== project.id))}><Trash2 size={16} /></button></article>)}</div> : <div className="contractor-empty-state"><strong>No projects saved yet</strong><span>Add a project brief above to start your register.</span></div>}
      </section>
    </ContractorToolLayout>
  );
}
