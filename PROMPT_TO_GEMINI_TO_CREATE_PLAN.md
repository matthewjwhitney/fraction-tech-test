Fraction.work: Async Screening Exercise
I am applying for a job with a company called Fraction and they want to me complete the technical test as described in their message below. They want me to use AI. Help me generate an optimal plan to give Cursor AI IDE that will generate the best quality project. 

<Instructions from Fraction>
Matthew J. Whitney,
Great chatting with you! For the last stage of our process, we ask you to complete a 1-2 hour async exercise, followed by a technical interview where you present your work.
Async Technical Exercise
1. You should spe
nd 1-2 hours on the project - use AI to move faster, and be prepared to show how you used AI.
2. Build an app using the following technologies:
    Front End: React / Angular / Vue (choose one)
    Server side: Javascript / Python / C# / Golang / PHP (choose one)
    Database: Postgres / MySQL / SQL Server / MongoDB (choose one)
3. The Project:
Use the baseball data API: https://api.hirefraction.com/api/test/baseball
The UI will be simple: List out the players along with their stats from the API
Order the players on the list by hits or HRs.
When a user clicks on a player in the list, they should see a description of the
player. This description should be LLM-generated.
Include an Edit button on the UI enabling a user to edit a player’s data.
Be prepare to show a demo of your working app AND a walkthrough of your code in the following technical interview.
Thanks, 
Fraction.work Team
</Instructions from Faction>

I want to use next.js with tailwind and shadcn, we probably won't need a separate server if we’re using next.js, and for database we’ll use supabase because it has a good mcp server and will make setting up auth and database quickly. Let’s use vercel ai sdk for the integration with the llm

The biggest issue in the requirements i can identify is that we only have one api endpoint to fetch the data but the instructions require the user to be able to edit the data. There are no other requirements stated about these discrepancies. Normally an API would have an update endpoint if the users will be updating the data. We also dont know if the data from the api endpoint will change over time but looking at the data it is an historical dataset so probably not. Since the dataset is historical i’m not sure why the user should be able to edit it but for the sake of the exercise let’s just assume there’s a reason. We dont know if all users should be editing the same data or have their own version of the data that theyre editing, Etc. Normally i would ask the client or stakeholders that i’m working with to give more details but in this case i have to demo something with the instructions we have so i’ll put some thoughts in the UX that i think we should do.

For the best use of supabase database let’s assume the data from the api doesnt change, because the users being allowed to edit the data implies this, and when the user loads the app, we’ll fetch the data and upload it to the database. For the best use of supabase auth, each user will have their own set of data so there will be a user id associated with each row of data and they can edit their own data.

The LLM will need to create a schema, create server actions or api routes for fetching data, inserting data, and editing the data, an then create the ui to show the data, allow the data to be edited, and then update the data in the database. The first page they see should be a login page, just use the simplest auth setup with supabase. Then when theyre authenticated they should see a list of the data in a clean modern design. Maybe a data table that is editable. For the best ux let’s use a debounce and then update the data in teh database realtime as teh user is editing. Let’s show a badge at the top that indicates the state of the app, fetching data, inserting data, syncing changes, synced, etc. As mentioned in the requirements if we click the player, let’s have it open a popover that shows a description of the player that is llm generated. When we fetch teh data from the api and we insert it into the database, let’s pre-query the LLM for each player to get a generate description and insert that in the database at that time so the description doesnt need to load when the user wants to see the detail. As mentioned in teh requirements make the table sortable 

