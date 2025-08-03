
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type UpdateTaskInput, type CreateTaskInput } from '../schema';
import { updateTask } from '../handlers/update_task';
import { eq } from 'drizzle-orm';

// Helper to create a test task
const createTestTask = async (input: CreateTaskInput) => {
  const result = await db.insert(tasksTable)
    .values({
      title: input.title,
      description: input.description
    })
    .returning()
    .execute();
  return result[0];
};

describe('updateTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update task title', async () => {
    // Create test task
    const testTask = await createTestTask({
      title: 'Original Title',
      description: 'Original description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      title: 'Updated Title'
    };

    const result = await updateTask(updateInput);

    expect(result.id).toEqual(testTask.id);
    expect(result.title).toEqual('Updated Title');
    expect(result.description).toEqual('Original description'); // Should remain unchanged
    expect(result.completed).toEqual(false); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > testTask.updated_at).toBe(true); // Should be updated
  });

  it('should update task description', async () => {
    const testTask = await createTestTask({
      title: 'Test Task',
      description: 'Original description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      description: 'Updated description'
    };

    const result = await updateTask(updateInput);

    expect(result.title).toEqual('Test Task'); // Should remain unchanged
    expect(result.description).toEqual('Updated description');
    expect(result.updated_at > testTask.updated_at).toBe(true);
  });

  it('should update task completion status', async () => {
    const testTask = await createTestTask({
      title: 'Test Task',
      description: 'Test description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      completed: true
    };

    const result = await updateTask(updateInput);

    expect(result.title).toEqual('Test Task'); // Should remain unchanged
    expect(result.description).toEqual('Test description'); // Should remain unchanged
    expect(result.completed).toEqual(true);
    expect(result.updated_at > testTask.updated_at).toBe(true);
  });

  it('should update multiple fields at once', async () => {
    const testTask = await createTestTask({
      title: 'Original Title',
      description: 'Original description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      title: 'Updated Title',
      description: 'Updated description',
      completed: true
    };

    const result = await updateTask(updateInput);

    expect(result.title).toEqual('Updated Title');
    expect(result.description).toEqual('Updated description');
    expect(result.completed).toEqual(true);
    expect(result.updated_at > testTask.updated_at).toBe(true);
  });

  it('should set description to null', async () => {
    const testTask = await createTestTask({
      title: 'Test Task',
      description: 'Original description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      description: null
    };

    const result = await updateTask(updateInput);

    expect(result.description).toBeNull();
    expect(result.title).toEqual('Test Task'); // Should remain unchanged
  });

  it('should save updated task to database', async () => {
    const testTask = await createTestTask({
      title: 'Original Title',
      description: 'Original description'
    });

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      title: 'Database Test Title',
      completed: true
    };

    await updateTask(updateInput);

    // Verify in database
    const updatedTasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, testTask.id))
      .execute();

    expect(updatedTasks).toHaveLength(1);
    expect(updatedTasks[0].title).toEqual('Database Test Title');
    expect(updatedTasks[0].completed).toEqual(true);
    expect(updatedTasks[0].description).toEqual('Original description');
    expect(updatedTasks[0].updated_at > testTask.updated_at).toBe(true);
  });

  it('should throw error for non-existent task', async () => {
    const updateInput: UpdateTaskInput = {
      id: 999999, // Non-existent ID
      title: 'Updated Title'
    };

    await expect(updateTask(updateInput)).rejects.toThrow(/task with id 999999 not found/i);
  });

  it('should always update the updated_at timestamp', async () => {
    const testTask = await createTestTask({
      title: 'Test Task',
      description: 'Test description'
    });

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateTaskInput = {
      id: testTask.id,
      title: 'Same Title Change' // Even small changes should update timestamp
    };

    const result = await updateTask(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > testTask.updated_at).toBe(true);
  });
});
