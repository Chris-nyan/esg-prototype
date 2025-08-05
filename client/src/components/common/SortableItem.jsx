import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export function SortableItem(props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: props.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li ref={setNodeRef} style={style} {...attributes} {...listeners} className="p-4 bg-white border-b flex items-center cursor-grab">
      <span className="text-gray-500 mr-4 w-6 text-center">{props.index + 1}</span>
      <span className="font-medium text-gray-800">{props.title}</span>
    </li>
  );
}