/**
 * @module pages/explore/components/CreateEventModal.tsx
 * Form for publishing an event to Global Pulse.
 */
import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { useCreateEventMutation } from '@/services/api';
import { runAction } from '@/utils/apiShapes';
import { INPUT_CLASS, ModalShell, PRIMARY_BTN } from '@/components/common/ui';

export function CreateEventModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ title: '', city: '', address: '', startDate: '', description: '' });
  const [createEvent, { isLoading }] = useCreateEventMutation();
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
    className: INPUT_CLASS,
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const start = new Date(form.startDate);
    if (!form.title.trim() || !form.city.trim()) {
      toast.error('Add an event name and city');
      return;
    }
    if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
      toast.error('Choose a future date and time');
      return;
    }
    const ok = await runAction(
      createEvent({
        title: form.title.trim(),
        city: form.city.trim(),
        address: form.address.trim() || undefined,
        description: form.description.trim() || undefined,
        startDate: start.toISOString(),
      }),
      'Event created',
      'Could not create event'
    );
    if (ok) onClose();
  };

  const labelClass = 'block text-xs font-semibold text-black dark:text-slate-200';
  return (
    <ModalShell title="Create event" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-3.5">
        <label className={labelClass}>
          Event name
          <input type="text" maxLength={120} {...field('title')} />
        </label>
        <label className={labelClass}>
          City
          <input type="text" {...field('city')} />
        </label>
        <label className={labelClass}>
          Address (optional)
          <input type="text" {...field('address')} />
        </label>
        <label className={labelClass}>
          Date and time
          <input type="datetime-local" {...field('startDate')} />
        </label>
        <label className={labelClass}>
          Description (optional)
          <textarea rows={3} {...field('description')} className={`${INPUT_CLASS} h-auto py-2.5`} />
        </label>
        <button type="submit" disabled={isLoading} className={PRIMARY_BTN}>
          {isLoading ? 'Creating…' : 'Create event'}
        </button>
      </form>
    </ModalShell>
  );
}
