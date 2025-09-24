import { createWorkersAI } from 'workers-ai-provider';
import { generateObject } from 'ai';
import { z } from 'zod';

type Env = {
	AI: Ai;
};

const UserSchema = z.object({
	id: z.string(),
	name: z.string(),
});

const NotesSchema = z.object({
	id: z.string(),
	planId: z.string().nonempty(),
	activityId: z.string().nonempty(),
	content: z.string().nonempty(),
});

const CostSchema = z.object({
	id: z.string(),
	planId: z.string().nonempty(),
	activityId: z.string().nonempty(),
	amount: z.number(),
	name: z.string(),
});

const UrlSchema = z.object({
	id: z.string(),
	planId: z.string().nonempty(),
	activityId: z.string().nonempty(),
	url: z.string().nonempty(),
	name: z.string(),
});

const ChecklistSchema = z.object({
	id: z.string(),
	planId: z.string().nonempty(),
	activityId: z.string().nonempty(),
	item: z.string().nonempty(),
	completed: z.number().default(0),
	assignees: z.array(UserSchema),
});

const ActivitySchema = z.object({
	id: z.string(),
	planId: z.string().nonempty(),
	name: z.string().nonempty(),
	description: z.string().optional(),
	fromTime: z.string().default('00:00'),
	toTime: z.string().default('00:00'),
	dateOrder: z.number().default(3),
	notes: z.array(NotesSchema),
	costs: z.array(CostSchema),
	urls: z.array(UrlSchema),
	checklists: z.array(ChecklistSchema),
	coverImageUrl: z.string().optional(),
});

const BasePlanSchema = z.object({
	id: z.string(),
	name: z.string().min(1, 'Name is required'),
	description: z.string().optional(),
	visibility: z.string().default('PUBLIC'),
	numberOfDays: z.number().refine((val) => val >= 1 && val <= 30, {
		error: 'Number of days must be between 1 and 30',
	}),
	coverImageUrl: z.string().optional(),
	startDate: z.string().optional(),
	path: z.string(),
	billingPlan: z.string().default('FREE'),
	users: z.array(UserSchema).default([]),
	activities: z.array(ActivitySchema).default([]),
});

const prompt = `
Generate a 3-days plan for shibuya trip.

Note:
You are a planning assistant.
You always reply in the same language the user used. 
Be concise and clear.
No explanations, no markdown. 
Do not omit any required field.
All string fields must be non-empty. 
All number fields must be valid integers.
Always return users: [].
No need to generate cover image url field.
If a field is optional or empty, still include it as empty string or empty array.
Add a randomly id based on UUID4 if needed

Important rules:
- Always include all required fields, even empty.
- Every activity.planId must equal plan.id.
- All subtask objects (notes, costs, urls, checklists) must use the same planId as plan.id and the same activityId as activity.id.
`;

export default {
	async fetch(_: Request, env: Env) {
		const workersai = createWorkersAI({ binding: env.AI });
		const result = await generateObject({
			model: workersai('@cf/meta/llama-3.1-8b-instruct-fast'),
			prompt: prompt,
			schema: BasePlanSchema,
		});

		return Response.json(result.object);
	},
};
