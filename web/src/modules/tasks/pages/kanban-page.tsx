import { useEffect, useMemo, useState } from 'react';
import { DragDropContext, Draggable, Droppable, DropResult } from 'react-beautiful-dnd';
import { fetchTasks, updateTask } from '@/modules/tasks/services/tasks.api';
import { PageTitle } from '@/shared/components/page-title';
import { Card } from '@/shared/ui/card';
import { Task } from '@/shared/types/api';

const statuses: Task['status'][] = ['Todo', 'InProgress', 'Blocked', 'Done'];

export function KanbanPage() {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    fetchTasks().then(setTasks).catch(() => setTasks([]));
  }, []);

  const columns = useMemo(() => {
    return statuses.map((status) => ({
      id: status,
      title: status,
      items: tasks.filter((task) => task.status === status),
    }));
  }, [tasks]);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const taskId = result.draggableId;
    const nextStatus = result.destination.droppableId as Task['status'];
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, status: nextStatus } : task)));
    await updateTask(taskId, { status: nextStatus });
  };

  return (
    <div>
      <PageTitle title="Kanban" subtitle="Drag and drop fluide avec colonnes dynamiques." />
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid gap-4 lg:grid-cols-4">
          {columns.map((column) => (
            <Card key={column.id} className="min-h-[420px] bg-muted/40">
              <h3 className="mb-3 font-semibold">{column.title}</h3>
              <Droppable droppableId={column.id}>
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3">
                    {column.items.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(draggable) => (
                          <div
                            ref={draggable.innerRef}
                            {...draggable.draggableProps}
                            {...draggable.dragHandleProps}
                            className="rounded-md border bg-card p-3"
                          >
                            <p className="font-medium">{task.title}</p>
                            <p className="text-xs text-muted-foreground">{task.priority} | ecart {task.planningGapDays}j</p>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </Card>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}
