
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type DeleteTaskInput } from '../schema';
import { deleteTask } from '../handlers/delete_task';
import { eq } from 'drizzle-orm';

describe('deleteTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing task', async () => {
    // Create a task first
    const createResult = await db.insert(tasksTable)
      .values({
        title: 'Task to Delete',
        description: 'This task will be deleted',
        completed: false
      })
      .returning()
      .execute();

    const taskId = createResult[0].id;

    const input: DeleteTaskInput = {
      id: taskId
    };

    const result = await deleteTask(input);

    expect(result.success).toBe(true);

    // Verify task is actually deleted from database
    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasks).toHaveLength(0);
  });

  it('should throw error when trying to delete non-existent task', async () => {
    const input: DeleteTaskInput = {
      id: 999999 // Non-existent ID
    };

    await expect(deleteTask(input)).rejects.toThrow(/Task with ID 999999 not found/i);
  });

  it('should not affect other tasks when deleting one task', async () => {
    // Create multiple tasks
    const task1Result = await db.insert(tasksTable)
      .values({
        title: 'Task 1',
        description: 'First task',
        completed: false
      })
      .returning()
      .execute();

    const task2Result = await db.insert(tasksTable)
      .values({
        title: 'Task 2',
        description: 'Second task',
        completed: true
      })
      .returning()
      .execute();

    const task1Id = task1Result[0].id;
    const task2Id = task2Result[0].id;

    // Delete only the first task
    const input: DeleteTaskInput = {
      id: task1Id
    };

    const result = await deleteTask(input);

    expect(result.success).toBe(true);

    // Verify only the first task is deleted
    const remainingTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(remainingTasks).toHaveLength(1);
    expect(remainingTasks[0].id).toBe(task2Id);
    expect(remainingTasks[0].title).toBe('Task 2');
  });
});
