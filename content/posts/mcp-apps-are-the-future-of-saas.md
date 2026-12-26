---
title: MCP Apps are the future of SaaS
description: MCP Apps put your SaaS product's own UI inside Claude and ChatGPT. What they are, how they work, why products are heading there, and why your app stays.
published: 2026-12-14
tags: [mcp, mcp-apps, ai-agents, saas]
cover: /images/blog/mcp-apps-are-the-future-of-saas.jpg
coverAnimated: /images/blog/mcp-apps/cover.webp
coverCard: /images/blog/mcp-apps/cover.card.webp
---

What if the future of your SaaS product isn't another app, but MCP Apps? Your product's own screens, opening right inside Claude or ChatGPT the moment someone needs them. A sprint board when someone asks about the sprint. A chart when someone asks why signups dipped. A form to check before anything is sent.

> [!TLDR]
> - MCP Apps put your product's own UI inside Claude, ChatGPT and other AI chats.
> - Ship many small apps on one MCP server, not your whole app in one frame.
> - Your app stays. It just stops being the only way in.

Here's my bet. **In a few years, most products people use at work will reach their users through MCP Apps**, backed by one MCP server that exposes everything the product can do. A lot of their use will start inside an AI chat.

If you've spent years building your app, that probably sounds like bad news. It isn't. **Your app doesn't go away**, and the work you put into it isn't wasted. It stays the best experience of your product. It just stops being the only way in, and the components you already built are what your product will look like inside the chat.

![Animation. On the left, the Tasklane web app: a sidebar, a sprint board, a signups chart and a new-task form. On the right, an AI chat. Someone asks what's left this sprint, and the sprint board lifts out of the app and lands in the chat as a card. They ask why signups dipped, and the chart flies over. They ask to add a task, and the new-task form follows.](/images/blog/mcp-apps/hero.webp "Your app stays. Its pieces show up in the chat, the moment someone asks for them. (Illustration: Tasklane is made up.)")

Think of a brand with a flagship store. The flagship has every product and every aisle, and it stays open. But most shoppers spend their day in the big department store across the street, so the brand opens a counter there too: in its own colours, with just what a shopper needs right now, stocked from the same stockroom. When a shopper wants more, the counter points them across the street.

Some of this is already true, and some of it is a prediction. I'll say which is which.

## Your users already moved into AI chat

**Here's what is true today.** ChatGPT reached 900 million weekly active users in February 2026. In January, Claude started running interactive apps from Asana, Figma, Slack, Canva, monday.com and others right inside the conversation. Atlassian, Linear and Asana each run an official MCP server, so an AI agent can read and change the work in them.

That's where people spend their day now: in a chat window, asking for things. When they need your product, the question isn't whether they'll open a new tab. It's whether your product can show up in the chat they're already in.

And people aren't your only users anymore. Take a project tracker. Today a person opens it, finds the bug, drags it to "In review" and checks what's blocking the release. Tomorrow that person types "move the login bug to review and tell me what's blocking the release" into Claude, and an agent does the clicking. The person is still there, behind the agent. My bet is that for trackers like Jira, agents will soon make more of the calls than people do.

> [!IMPORTANT] Two doors
> Your product needs **one door an agent can call**, and **one a person can see and click**. An MCP server is the first. MCP Apps are the second, and they're the one this post is about.

## What are MCP Apps?

MCP Apps are interactive views that an MCP server ships with its tools, so Claude, ChatGPT and other AI chats can show your product's own UI right in the conversation. To see why that matters, it helps to separate the two pieces.

![Animation in two windows. In an AI chat, someone asks what's blocking the sprint. A Tasklane card opens: Onboarding flow, blocked, with a button to ask Mia to review it. The pointer clicks Assign, the card says Assigned, and in the Tasklane app on the right the Onboarding card moves to Review. Then they ask to add a task. A preview opens to check first, they click Create, and the new task appears in the app's To do column. Below the app, the Tasklane MCP server lists each tool as it's called: show_blockers and draft_task from the model, move_issue and create_task from the view, on a click.](/images/blog/mcp-apps/ask-see-done.webp "You ask, your app's view opens, one click does the work, and the full app shows the same change. One server behind both. (Illustration: Tasklane is made up.)")

An **MCP server** exposes tools: functions with a name, a description and an input schema. The model calls them to read data or take actions. That's the agent's door. It works with no UI at all.

An **MCP App** puts a view on a tool. That's the person's door. The official announcement says it in one line:

> MCP Apps let tools return rich, interactive interfaces instead of plain text.

MCP Apps became the first official MCP extension on January 26, 2026, and Claude, ChatGPT, VS Code, Goose and others support them.

![Animation of a colour picker MCP App running inside a Claude conversation: the user picks colours in an interactive widget right in the chat.](/images/blog/mcp-apps/colorpicker-claude.webp "A real MCP App: a colour picker running inside Claude. Animation from the MCP Apps launch post.")

Under the hood it's simpler than it sounds:

- A tool points at a UI resource with `_meta.ui.resourceUri`. The resource has a `ui://` address and holds "bundled HTML/JavaScript".
- The host fetches that bundle and "renders it in a sandboxed iframe". So an MCP App is a web page: your HTML, CSS and JavaScript in one file, running in a sandbox inside the chat.
- The page talks to the host "via JSON-RPC over `postMessage`". It can't reach your API on its own: by default the sandbox blocks network requests, and the page never sees the user's token.
- When the user clicks something, the page asks the host to call a tool on your server. The host forwards the call over its own connection, and the answer comes back the same way.

Here's one round trip. A user asks Claude to "show my sprint". The model calls your `show_sprint` tool, your server returns the sprint as data, and Claude renders your sprint view inline. The user drags a card to "In review". The view calls `move_issue`, a tool only the view can see. Your server checks the user can do it, updates the issue and returns the new sprint, and the board re-renders. **Nobody typed a prompt for that drag.**

![A swimlane diagram with four lanes: you, the AI chat, your view in a sandboxed iframe, and your MCP server. Steps 1 to 4 are the model's turn: you say show my sprint, the model calls show_sprint, the server returns the data and the ui:// page, and the chat renders the board in your view. Steps 5 to 8 are highlighted as the user clicks, with no prompt and no model: you drag a card, the view calls move_issue, the chat passes it on and adds your token, the server checks and saves, and the view redraws with the new sprint.](/images/blog/mcp-apps/round-trip.webp "One round trip. The model opens the view; after that, clicks go straight to your server through the host.")

The view can also talk to the conversation. It can tell the model what it's showing, and it can post a message as the user. The order matters. In a test I ran, a button sent "Ask Claude about this order" with only the order's id. Claude answered from the first tool result, which was stale, and said it had no way to look further. Sending what the view showed as model context first fixed it.

For a deeper look at how the pieces fit together, read [MCP Apps in a nutshell](https://smithg09.substack.com/p/mcp-apps-in-a-nutshell) by Smith Gajjar.

## MCP server vs. MCP Apps: why you need both

If a server already lets an agent do everything, why ship views at all?

**Because text is slow for people.** The MCP announcement names the problem: "With text responses, every interaction requires another prompt." Show twelve tasks as text, ask to move one, read the confirmation, ask what's left. A board does that with one drag.

![The same ChatGPT question, \"Can you show me homes in the Bay Area that are good to buy?\", answered two ways. Left, a text answer: long paragraphs of market highlights and considerations. Right, the Zillow app: a map with price pins and listing cards with prices, beds and baths.](/images/blog/mcp-apps/zillow-text-vs-app.webp "Same question, two answers in ChatGPT: text, and the Zillow app. Screenshots from OpenAI's \"What makes a great ChatGPT app\".")

**Because the experience is your product.** A plain-text answer is the model's voice, and every product sounds the same in it. A view looks and behaves like you. People learn it, remember who made it, and pick you again next time. Without views, you're a data source behind someone else's answer. With them, you're a product the user sees and chooses.

**Because people still need to see and decide.** OpenAI's guide for ChatGPT apps has a good filter. "Know: Does it let the user work with new context or data they couldn't see otherwise in ChatGPT?" "Do: Does the app take real actions on the user's behalf?" "Show: Does the app present information in a clearer, more actionable UI than plain text?" A server covers Know and Do. Show is why the app exists, and in most work products, a lot of things are worth showing: a board, a timeline, a diff, a chart, a form to check before it's sent.

## Many small MCP Apps, one big server

So if the product moves into the chat, do you bundle your whole web app into one MCP App and render it there? No. That's the one move both hosts warn against.

OpenAI: "A common first thought is to list all of your product's features and ask, 'How do we bring these into ChatGPT?'" In practice, "it usually produces a large, fuzzy surface area that's hard for the model to navigate and hard for users to understand." Their conclusion: "the best apps look surprisingly small from the outside. They don't try to recreate the entire product."

Claude's design guidelines say the same in layout terms. "Design your app as an extension of the conversation rather than a separate app that appears alongside it." They list "deep navigation such as drill-ins, breadcrumbs, or multiple views" as something to avoid.

There are mechanical reasons too. The model picks a tool by its description, and one `open_app` tool describes nothing. A whole app also brings its router, its login and its own network calls, which the sandbox blocks.

![Two AI chats with the same request, move the login bug to review. Left, marked with a cross, your whole app in one frame: Tasklane's sidebar, tabs and board squeezed into the chat, covered by a sign-in form, with an error saying the fetch to api.tasklane.app was blocked by the sandbox. Right, marked with a tick, many small apps on one server: an update_task card shows Safari login moved to Review, and a find_tasks card lists what's left in the sprint.](/images/blog/mcp-apps/big-vs-small.webp "The same request two ways. A whole app brings its own login and network calls, which the sandbox blocks. Small apps open for one job, already logged in through the host.")

The shape that works is the other way round: **many small MCP Apps on one big server**. Each MCP App is a focused view for one job. Underneath them, the server is the whole product: every capability, as tools an agent can call. Small doesn't mean shallow, either. An app can start as a card in the conversation and open full screen when the job needs room. Claude's guidelines: "Full screen mode gives complex interactions an immersive interface."

![The Zillow app in full screen inside ChatGPT, with a large map of listings next to the conversation.](/images/blog/mcp-apps/zillow-fullscreen.webp "Small doesn't mean shallow: the Zillow app in full screen in ChatGPT. Screenshot: OpenAI.")

**The chat becomes the navigation.** In your app, a person clicks through menus to find the right screen. In Claude, they say what they want, and the model opens the right app with the right data already in it. You don't need a menu when the user can just ask.

## Example: a project tracker inside Claude

Here's a project tracker built as one server with many apps. The product and the tool names are made up. The direction is real: Atlassian, Linear and Asana all run MCP servers today, and Asana's app in Claude already builds timelines from a chat.

![Asana's app inside a Claude conversation. The user asked Claude to make a project to track requests for a brand creative team, and an Asana card shows a Creative Request Management project with List and Gantt tabs, its tasks with due dates and priorities, and a Create project button.](/images/blog/mcp-apps/asana-in-claude.jpg "A real one: Asana's app inside Claude, with List and Gantt views and a Create project button. Screenshot: Anthropic, via TechCrunch.")

| Job | Tool | App |
|---|---|---|
| Find my tasks | `find_tasks` | A list card, each row with its status and a quick action |
| Change a status | `update_task` | None needed. "Move it to review" is a sentence |
| Run a sprint | `show_sprint` | A board that opens full screen: drag cards, assign with a click |
| Plan a release | `show_roadmap` | A timeline to move dates and see what slips |
| Turn this chat into tasks | `create_tasks` | A preview to check and edit before anything is written |
| Triage new bugs | `triage_inbox` | A queue: accept, assign or close, one card at a time |
| Report on the quarter | `report` | A chart the user can filter, then "ask Claude about this dip" |
| Summarize my week | `summarize_week` | None. Text is the better answer |

Look at what happened to the product. Everything a person does in the tracker can now also happen from the chat. Not as one website squeezed into a frame, but as capabilities the model can reach, with a view for each moment a person needs to see something.

**The same tools serve both audiences.** An agent with no UI calls `update_task` directly. A person drags a card on the board, and the board calls the same server. You build each capability once.

**Each app shows up when it's needed.** The sprint board opens when someone asks about the sprint. The triage queue opens when someone asks what came in overnight. Nobody has to remember where a screen lives.

**Writes get a preview.** Turning a conversation into twenty tasks is the moment a person should look first. The model drafts, the app shows the draft, and the user confirms.

## Does your SaaS app become obsolete?

**No.** Take a breath: nothing in this post asks you to throw your app away. **Your app is still the best place to use your product.** It has room for everything: the deep views, the workflows that take an hour, the keyboard shortcuts power users live in, onboarding, billing and admin. A view inside a chat will never beat that, and it doesn't need to.

What changes is that your app stops being the only door. Think of the MCP Apps as your product reaching out to where people already are. Someone in Claude asks about the sprint, and your board opens right there, with your design and your interactions. When they need more, the app links them to the exact place in your full product. Some users will live in your app all day. Others will touch your product mostly from Claude. Both are your users, and both are using your product.

![Two windows. Left, labelled your app, the full product: the Tasklane web app with its sidebar, tabs and a four-column sprint board. Right, labelled an MCP App, one job in the chat: someone asks what's left in the sprint, and a Tasklane card lists three open tasks with an Open in Tasklane link. A dotted arrow runs from the link back to the app, labelled when the job needs more room.](/images/blog/mcp-apps/two-doors.webp "Same product, two doors: the full app, and an MCP App in the chat that links back to it. (Illustration: Tasklane is made up.)")

What it does flip is how you build. Today most teams build the web app and add an API for integrations. In the MCP world, the server comes first, because every interface is a client of it: your full app, the apps in Claude and ChatGPT, and agents with no UI at all. Build each capability once, in the server, and every door gets it.

![Three windows on top: your app with its sprint board, an AI chat with a Tasklane card and an Assign button, and an AI agent calling find_tasks, update_task and assign_task. Arrows connect each one to a block below: your MCP server, every capability built once, with tools find_tasks, update_task, assign_task, show_sprint, create_tasks and report.](/images/blog/mcp-apps/one-server-three-doors.webp "Server first: your app, your MCP Apps and AI agents are all clients of one MCP server. (Illustration.)")

> This isn't a rewrite. It's more reach for the product you already have.

The same capabilities, the same design and the same brand, in more places people already spend their day.

## What it means for founders and product teams

**Design tools, not pages.** Each tool is named for a job a person or agent wants done, with a description the model can act on. `find_tasks` is a tool. `GET /v2/issues/search` is an endpoint.

**Your components become your apps.** You already have a task row, a status picker and a sprint board. If they're reusable components, they're most of your MCP Apps already. [Smith Gajjar](https://www.smithgajjar.dev/) and I are building [to-mcp-app](https://github.com/ITZSHOAIB/to-mcp-app), an open-source library that runs an existing React component as an MCP App with one config file. It isn't released yet, but a prototype ran an unchanged component in Claude and ChatGPT.

**Descriptions are your new discoverability.** The model reads them to decide whether to call you, and it reads nothing else about the tool. I made the same point about subagents in [Your subagent is a tool call](/blog/your-subagent-is-a-tool-call). Write them for the model, the way you'd write a landing page for a person.

**Pricing gets harder.** Per-seat pricing assumes a person who logs in. When one agent works across a team's tasks through one connection, what is a seat? I don't know. Pricing per action or per outcome may fit better, but that's a guess.

**The real question is why the model should call you.** When every product is reachable from the same chat, being reachable isn't an advantage. The data you hold, how well your actions work, how good your apps feel and how much people trust them are.

## Challenges: auth, permissions and trust

**Authentication.** The MCP spec uses OAuth, and the token is issued for your server. If your server calls other APIs, the spec says it "MUST NOT pass through the token it received from the MCP client". Each upstream gets its own token.

**Permissions.** A tool only your app can call is hidden from the model, not protected. Any MCP client holding a valid token can call it, and a host without MCP Apps lists it to its model like any other tool. Claude adds another reason: "When your view calls your own server's tools with `app.callServerTool`, the user doesn't see the prompt." So check every call on your server as if it came from any code holding the user's token.

![Hidden from the model is not protected. Two callers on the left: your view in the chat, where a card is dragged to Review, and any MCP client with a token, calling move_issue to set issue 212 to done with no view and no click. Both arrows reach the same move_issue tool on your MCP server, which only the view calls in theory. Below it: so check every call. Is the token valid for this server, can this user edit issue 212, and is done a move they're allowed.](/images/blog/mcp-apps/permissions.webp "A tool only your view calls is still a tool anyone with a token can call. Check every call on the server.")

**Trust.** Your app runs in a frame the host controls, next to answers you didn't write. The spec's own threat model lists phishing. Users will trust your app only as far as they trust the host.

**Interoperability.** Hosts differ. The official list of clients changes, ChatGPT has its own extras, and each host has its own display modes and theme. And "if host does not support MCP Apps, tool behaves as standard tool", so every tool still has to make sense as plain text.

![Animation of the same colour picker MCP App running inside Visual Studio Code.](/images/blog/mcp-apps/colorpicker-vscode.webp "The same colour picker in VS Code: one MCP App, many hosts. Animation from the MCP Apps launch post.")

**A coherent product.** Your product now shows up as pieces, inside someone else's interface. Each piece should still feel like you: follow the host's theme, keep your interaction patterns, and keep the same words everywhere.

**Platform risk.** If your product lives inside Claude and ChatGPT, they own the window, the directory and the user relationship. MCP is an open protocol, so the same server works in every host. That helps, but it doesn't make the risk go away.

## The future of SaaS

> [!IMPORTANT] The bet
> MCP Apps are how SaaS products will meet their users next: **your product's own UI, in the chat, backed by an MCP server.**

Agents will call it more than people do, and people will reach it from the AI chat they already have open as often as from your own app. Your app stays the fullest experience of the product. It's just no longer the only place the product lives.

How fast? I don't know. MCP Apps has been an official extension for less than a year, and the list of hosts is still changing. But the pieces are here: the protocol, the hosts, the launch partners and the users. The products that move first get to shape what "using an app" means inside a chat.

## Try it tomorrow

- Write down the ten jobs people do most in your product, each as one sentence a user would say to an AI. Those are your first tools.
- For each one, ask whether a person needs to see something to do it well. Those are your first apps.
- Pick the one screen people open most, and imagine it opening in Claude with the right data already in it. What does it need to show, and what can go?

```prompt title="Map your product to an MCP server with apps" open
Read this codebase and list the jobs a user does with this product, as one sentence each, the way they would ask an AI assistant. For each job, propose one MCP tool: a name, a one-sentence description written for a model, and its inputs. Then mark which jobs need an MCP App (an interactive view inside the chat) because the user has to see, compare or check something, and say why. For those, point me to the existing UI components that could render the app, and flag every tool that writes data and should show a preview before it does. Finally, list what works best in the full app and should link there. Don't change anything yet.
```

## Sources

- MCP, [MCP Apps: bringing UI capabilities to MCP clients](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/), MCP blog (January 2026), and the [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview)
- MCP, [MCP Apps specification](https://github.com/modelcontextprotocol/ext-apps/blob/ceb8dba531b4b381f9167b850ee30c221c806e8f/specification/2026-01-26/apps.mdx), and the [authorization security considerations](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f440e1ea5997b8d47a736435652f99ccb7b5eeed/docs/specification/2026-07-28/basic/authorization/security-considerations.mdx)
- Anthropic, [Your favorite work tools are now interactive connectors inside Claude](https://claude.com/blog/interactive-tools-in-claude) (January 2026)
- Anthropic, [MCP Apps design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines) and [App tools](https://claude.com/docs/connectors/building/mcp-apps/app-tools), Claude docs
- Smith Gajjar, [MCP Apps in a nutshell](https://smithg09.substack.com/p/mcp-apps-in-a-nutshell), Substack
- OpenAI, [What makes a great ChatGPT app](https://developers.openai.com/blog/what-makes-a-great-chatgpt-app), OpenAI developer blog
- TechCrunch, [Anthropic launches interactive Claude apps, including Slack and other workplace tools](https://techcrunch.com/2026/01/26/anthropic-launches-interactive-claude-apps-including-slack-and-other-workplace-tools/) (January 2026), source of the Asana screenshot
- TechCrunch, [ChatGPT reaches 900M weekly active users](https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users) (February 2026)
- Atlassian, [Rovo MCP server](https://developer.atlassian.com/cloud/rovo-mcp/); Linear, [MCP server](https://linear.app/docs/mcp); Asana, [MCP server](https://developers.asana.com/docs/mcp-server)
