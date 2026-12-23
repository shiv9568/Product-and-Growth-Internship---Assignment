import {readFileSync} from 'node:fs'
import {test,expect} from '@playwright/test'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {randomUUID} from 'node:crypto'
test('local MCP to dashboard and anonymous publication',async({page,browser})=>{
 const origin='http://localhost:3000'
 const local=JSON.parse(readFileSync('.hireflow/local.json','utf8'))
 const client=new Client({name:'browser-test',version:'1.0.0'})
 await client.connect(new StreamableHTTPClientTransport(new URL(origin+'/mcp'),{requestInit:{headers:{Authorization:'Bearer '+local.MCP_TOKEN}}}))
 const title='Fictional '+randomUUID().slice(0,8)
 const r=await client.callTool({name:'create_hiring_plan',arguments:{title,description:'Demo only',location:'Noida',requiredSkills:['React'],deadline:'2027-01-06',checklist:[{title:'Private task'}]}})
 await client.close()
 expect(r.isError).toBeFalsy()
 const p=JSON.parse((r.content as {text:string}[])[0].text)
 expect(p.url).toBe(origin+'/#plan/'+p.id)
 await page.goto(p.url)
 await expect(page.getByLabel('Job title')).toHaveValue(title)
 await page.getByLabel('Job title').fill(title+' edited')
 await page.getByText('Save changes',{exact:true}).click()
 await expect(page.getByText('Saved successfully')).toBeVisible()
 await page.getByLabel('Status for Private task').selectOption('done')
 await expect(page.getByText('1 of 1 completed · 100%')).toBeVisible()
 await page.reload()
 await expect(page.getByLabel('Job title')).toHaveValue(title+' edited')
 await page.getByText('Preview & publish').click()
 await page.getByText('Approve and publish').click()
 const link=await page.locator('a[target=_blank]').getAttribute('href')
 const guest=await browser.newPage({viewport:{width:390,height:844}})
 await guest.goto(origin+'/'+link)
 await expect(guest.getByRole('heading')).toHaveText(title+' edited')
 await expect(guest.getByText('Private task')).toHaveCount(0)
 await page.getByLabel('Job title').fill(title+' private')
 await page.getByText('Save changes',{exact:true}).click()
 await expect(page.getByText('Saved successfully')).toBeVisible()
 await guest.reload()
 await expect(guest.getByRole('alert')).toContainText('Record unavailable')
 await guest.close()
})
