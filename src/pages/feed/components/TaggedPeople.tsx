/**
 * @module pages/feed/components/TaggedPeople.tsx
 * "With …" line naming the people tagged in a post. Lists carry only their ids, so the post itself is read.
 */
import { useGetPostByIdQuery } from '@/services/api';
import { asList, toPerson, type ApiRecord } from '@/utils/apiShapes';

interface TaggedPeopleProps {
  postId: string;
  onOpenProfile?: (userId: string, username?: string) => void;
}

export function TaggedPeople({ postId, onOpenProfile }: TaggedPeopleProps) {
  const { currentData } = useGetPostByIdQuery(postId);
  const people = asList((currentData as { post?: ApiRecord } | undefined)?.post?.taggedUsers).map(toPerson);
  if (people.length === 0) return null;

  return (
    <p className="mt-2">
      With{' '}
      {people.map((person, i) => (
        <span key={person.id}>
          {i > 0 && ', '}
          <button
            type="button"
            onClick={() => onOpenProfile?.(person.id, person.username || person.name)}
            className="font-semibold hover:underline cursor-pointer"
          >
            {person.name}
          </button>
        </span>
      ))}
    </p>
  );
}
