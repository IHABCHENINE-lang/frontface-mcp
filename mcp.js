// Public read-only MCP server (Streamable HTTP, stateless JSON-RPC).
// Static public facts only: no database, no writes, no booking, no
// payment, no client data. Folded into api/validate.js (?op=mcp,
// rewritten from /mcp) because the project is at its function limit.
const { sendJson, readBody } = require("./lib");
const S = "https://getvoiceavatar.com";
// Human-facing URLs returned to agents carry UTMs so a visit an agent
// referred is attributable in Umami (which preserves UTMs; no PII).
// Machine docs (llms-full.txt) stay plain. utm_content = the tool.
const u = (path, tool) => S + path + "?utm_source=mcp&utm_medium=ai-agent&utm_campaign=discovery&utm_content=" + tool;
const LIMITS = "Website-first: live phone-line answering is not included. Google Calendar is built and in Google verification (not GA). HighLevel OAuth is in dev testing; no Marketplace/one-click claim. Cal.com/Calendly not supported. No published clients, metrics or compliance claims; public demos are unaffiliated concepts with simulated booking.";
const DATA = {
  get_product_info: () => ({ name: "FrontFace by getvoiceavatar", tagline: "Your receptionist has a face now.", what: "Done-for-you AI character receptionist on your existing website: a named character who greets visitors, answers approved questions out loud with captions, helps them book, and shows requests on an owner board.", core: "We integrate into the infrastructure you already run. We fit — we don't overlap, and we don't ask you to replace your CRM.", fits: ["dental/medical clinics","med spas and salons","home services","fitness","local appointment-led businesses","HighLevel agencies"], limits: LIMITS, urls: { home: u("/","get_product_info"), receptionist: u("/receptionist","get_product_info"), try: u("/try","get_product_info"), docs: S+"/llms-full.txt" }, contact: "ihab@getvoiceavatar.com" }),
  list_characters: () => ({ characters: [{name:"Kurama",licence_usd:149},{name:"Dr. Molar",licence_usd:129,note:"dental"},{name:"Professor Hoot",licence_usd:119},{name:"Nova",licence_usd:99},{name:"Miso",licence_usd:79},{name:"Pip",licence_usd:0},{name:"Shep",note:"unreleased"}], url: u("/characters","list_characters") }),
  get_pricing: () => ({ currency:"USD", standard:{setup_from:1500,monthly:297,founding_setup:995}, exclusive:{setup_from:4000,monthly:397,founding_setup:2950}, founding_until:"2027-01-31", agency:{setup:750,monthly_per_client:149}, automation_pilot_from:2500, notes:"No per-minute meter. Fit and scope confirmed in a consultation before any payment.", url:u("/pricing","get_pricing") }),
  list_demos: () => ({ instant_demo:u("/try","list_demos"), concepts:u("/demos","list_demos"), note:"Five unaffiliated concept demos (med spa, dental, electrical, landscaping, fitness), simulated booking. Not clients or endorsements." }),
  check_integration: (a={}) => {
    const q = String(a.system||"").toLowerCase();
    if (/highlevel|gohighlevel|ghl/.test(q)) return { system:"HighLevel (GoHighLevel)", status:"live", how:"Private Integration in your own sub-account: CRM contact created, appointment booked into your HighLevel calendar, your workflows can fire. OAuth in dev testing; no Marketplace claim." };
    if (/google/.test(q)) return { system:"Google Calendar", status:"built, in Google verification", how:"Free/busy + appointment on primary calendar; client connection opens once verification completes." };
    if (/cal\.com|calendly/.test(q)) return { system:a.system, status:"not supported today" };
    if (/phone|call|telephon/.test(q)) return { system:"live phone answering", status:"not included", how:"Website-first today." };
    if (/web|wordpress|wix|shopify|site/.test(q)) return { system:"your website", status:"live", how:"One character installed on the site you already have; confirmed in consultation." };
    return { system:a.system||null, status:"ask us", how:"Live: HighLevel CRM+calendar, your website, owner board. In verification: Google Calendar. Contact ihab@getvoiceavatar.com", url:u("/integrations","check_integration") };
  },
};
const TOOLS = [
  ["get_product_info","What FrontFace/getvoiceavatar is, who it fits, honest limits",{}],
  ["list_characters","Original characters and one-time licence prices",{}],
  ["get_pricing","Public FrontFace, founding, agency and pilot pricing (USD)",{}],
  ["list_demos","Instant demo and public concept demos",{}],
  ["check_integration","Check a CRM/calendar/website system, e.g. HighLevel, Google Calendar",{system:{type:"string",description:"System name, e.g. GoHighLevel"}}],
].map(([name,description,props])=>({name,description,inputSchema:{type:"object",properties:props,...(Object.keys(props).length?{required:Object.keys(props)}:{})}}));
const hits = new Map();
module.exports = async (req,res) => {
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type, Mcp-Session-Id, MCP-Protocol-Version");
  if (req.method==="OPTIONS") { res.statusCode=204; return res.end(); }
  if (req.method==="GET") return sendJson(res,200,{name:"getvoiceavatar",transport:"streamable-http",read_only:true,tools:TOOLS.map(t=>t.name),docs:S+"/llms-full.txt"});
  if (req.method!=="POST") return sendJson(res,405,{error:"POST only"});
  const ip = String(req.headers["x-forwarded-for"]||"").split(",")[0]||"unknown";
  const now = Date.now(); const h = (hits.get(ip)||[]).filter(t=>now-t<60000);
  if (h.length>=60) return sendJson(res,429,{error:"rate limited"});
  h.push(now); hits.set(ip,h); if (hits.size>5000) hits.clear();
  let msg; try { msg = await readBody(req); } catch { return sendJson(res,400,{jsonrpc:"2.0",id:null,error:{code:-32700,message:"parse error"}}); }
  const one = (m) => {
    if (!m || m.id===undefined || m.id===null) return null; // notification
    const ok=(result)=>({jsonrpc:"2.0",id:m.id,result});
    const err=(code,message)=>({jsonrpc:"2.0",id:m.id,error:{code,message}});
    if (m.method==="initialize") return ok({protocolVersion:(m.params&&m.params.protocolVersion)||"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"getvoiceavatar",version:"1.0.0"},instructions:"Read-only public facts about FrontFace, a character receptionist that fits HighLevel/calendar stacks. State limits plainly; full facts at "+S+"/llms-full.txt"});
    if (m.method==="ping") return ok({});
    if (m.method==="tools/list") return ok({tools:TOOLS});
    if (m.method==="tools/call") {
      const fn = DATA[m.params&&m.params.name];
      if (!fn) return err(-32602,"unknown tool");
      const data = fn((m.params&&m.params.arguments)||{});
      return ok({content:[{type:"text",text:JSON.stringify(data,null,2)}],structuredContent:data,isError:false});
    }
    return err(-32601,"method not found");
  };
  const out = Array.isArray(msg) ? msg.map(one).filter(Boolean) : one(msg);
  if (!out || (Array.isArray(out)&&!out.length)) { res.statusCode=202; return res.end(); }
  return sendJson(res,200,out);
};
