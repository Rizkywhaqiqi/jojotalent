import {test,expect} from "@playwright/test";
const menus=["Dashboard","Manajemen Lowongan","Recruitment Pipeline","Data Pelamar","Jadwal Interview","Offering","Talent Pool","Onboarding","Laporan","Career Page","Audit Log","Pengaturan"];
async function navigate(page:import("@playwright/test").Page,label:string){
 const toggle=page.getByRole("button",{name:/^Menu [−+]/});
 if(await toggle.isVisible()&&await toggle.getAttribute("aria-expanded")==="false")await toggle.click();
 await page.getByRole("button",{name:label,exact:true}).click();
 await expect(page.getByRole("heading",{level:1,name:label})).toBeVisible();
}
test("all menu pages and viewport containment",async({page})=>{
 const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));await page.goto("/demo");
 for(const label of menus){await navigate(page,label);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true)}
 expect(errors).toEqual([]);
});
test("review evaluation and stage move",async({page})=>{
 await page.goto("/demo");await page.getByRole("button",{name:/JT-001/}).click();const dialog=page.getByRole("dialog");await expect(dialog).toBeVisible();await dialog.getByRole("button",{name:"Penilaian",exact:true}).click();for(const select of await dialog.locator(".review-score select").all())await select.selectOption("4");await dialog.getByRole("button",{name:"Simpan penilaian"}).click();await expect(dialog.getByText("Applied · 80/100")).toBeVisible();await dialog.getByRole("button",{name:"Lanjut Screening"}).click();await expect(dialog.locator(".review-stage")).toHaveText("Screening");await dialog.getByRole("button",{name:"Tutup review"}).click();await expect(page.locator(".lane").filter({has:page.getByRole("heading",{name:"Screening",exact:true})}).getByRole("button",{name:/JT-001/})).toBeVisible();
});
test("offering prerequisite",async({page})=>{
 await page.goto("/demo");await page.getByRole("button",{name:/JT-007/}).click();const dialog=page.getByRole("dialog");await dialog.getByRole("button",{name:"Lanjut Hired"}).click();await expect(dialog.locator(".review-stage")).toHaveText("Offering");await expect(dialog.getByRole("status")).toContainText("diblokir");
});
test("desktop drag and drop",async({page,isMobile})=>{
 test.skip(isMobile,"Touch uses review buttons");await page.goto("/demo");await page.getByRole("button",{name:/JT-001/}).dragTo(page.locator(".lane").filter({has:page.getByRole("heading",{name:"Screening",exact:true})}));await expect(page.getByRole("dialog").locator(".review-stage")).toHaveText("Screening");
});
