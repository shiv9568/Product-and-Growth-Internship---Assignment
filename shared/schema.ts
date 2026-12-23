import {z} from 'zod'
const str=(n:number)=>z.string().trim().min(1).max(n)
const salary=z.number().nonnegative().max(999999999999.99).multipleOf(0.01).nullish()
export const task=z.strictObject({title:str(200),description:z.string().max(2000).optional(),dueDate:z.iso.date().nullish()})
const changed=(v:object)=>Object.keys(v).length>0
export const taskPatch=task.partial().extend({status:z.enum(['todo','in_progress','done']).optional()}).refine(changed)
const fields=z.strictObject({
 title:str(160),department:str(100).nullish(),location:str(160),
 workMode:z.enum(['remote','hybrid','onsite']).nullish(),experienceRange:str(80).nullish(),
 salaryMin:salary,salaryMax:salary,currency:z.string().regex(/^[A-Z]{3}$/).refine(c=>Intl.supportedValuesOf('currency').includes(c)).nullish(),
 description:str(5000),requiredSkills:z.array(str(80)).min(1).max(40).refine(a=>new Set(a).size===a.length),
 deadline:z.iso.date()
})
export function validPay(p:z.infer<typeof fields>){
 return (p.salaryMin==null && p.salaryMax==null || !!p.currency) &&
 (p.salaryMin==null || p.salaryMax==null || p.salaryMin<=p.salaryMax)
}
export const create=fields.extend({checklist:z.array(task).min(1).max(50)}).refine(validPay)
export const patch=fields.partial().extend({status:z.enum(['draft','active','closed']).optional()}).refine(changed)
