import {test,expect} from "@playwright/test";
test("internal readiness check fails closed in demo",async({request})=>{
 const response=await request.post("/api/internal/health",{headers:{Authorization:"Bearer invalid-test-token"}});
 expect(response.status()).toBe(404);
 expect(await response.text()).toBe("");
});
test("internal readiness check does not support GET",async({request})=>{
 const response=await request.get("/api/internal/health");
 expect(response.status()).toBe(405);
});
