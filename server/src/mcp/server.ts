import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { create, patch, taskPatch } from '../../../shared/schema.ts'
import { Fault, type services } from '../services/plans.ts'
export function tools(plans: ReturnType<typeof services>, origin: string) {
    const server = new McpServer({ name: 'hireflow', version: '1.0.0' })
    const summary = (p: { id: string, title: string, status: string, deadline: string, location: string, tasks: { status: string }[] }) => ({
        id: p.id, title: p.title, status: p.status, deadline: p.deadline, location: p.location,
        taskCount: p.tasks.length, completed: p.tasks.filter((t: { status: string }) => t.status === 'done').length, url: origin + '/#plan/' + p.id
    })
    async function result(work: () => Promise<unknown>) {
        try { return { content: [{ type: 'text' as const, text: JSON.stringify(await work()) }] } }
        catch (e) {
            const text = e instanceof Fault && e.status === 404 ? 'Record unavailable' : e instanceof z.ZodError || e instanceof Fault ? 'Check input fields, task count and salary range' : 'Operation failed'
            return { isError: true, content: [{ type: 'text' as const, text }] }
        }
    }
    const id = z.uuid()
    server.registerTool('create_hiring_plan', {
        description: 'Create a private draft with ordered checklist. Use annual salary amounts and ISO dates. Use null for missing pay, experience or work mode. Do not include candidate details.',
        inputSchema: create
    }, data => result(async () => summary(await plans.create(data))))
    server.registerTool('list_hiring_plans', { description: 'Read workspace plan summaries, most recently edited first.', inputSchema: z.strictObject({}) },
        () => result(async () => (await plans.list()).map(summary)))
    server.registerTool('get_hiring_plan', { description: 'Read one workspace plan including task IDs and statuses.', inputSchema: z.strictObject({ id }) },
        ({ id }) => result(async () => {
            const p = await plans.get(id)
            const { workspaceId, publishedSlug, activity, ...detail } = p
            return { ...detail, url: summary(p).url }
        }))
        
    server.registerTool('update_hiring_plan', { description: 'Edit specified fields on one plan. Revokes any public link. Cannot publish.', inputSchema: z.strictObject({ id, changes: patch }) },
        ({ id, changes }) => result(async () => summary(await plans.update(id, changes))))
    server.registerTool('update_hiring_task', { description: 'Set one task status and optionally due date. Revokes any public link.', inputSchema: z.strictObject({ id, status: taskPatch.shape.status.unwrap(), dueDate: z.iso.date().nullish() }) },
        ({ id, ...data }) => result(async () => summary(await plans.change(id, data))))
    return server
}
