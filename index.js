const express = require("express");
const jwt = require("jsonwebtoken");
const authMiddleware = require("./middleware/auth");

const app = express();


// IN-MEMORY DATABASE INFO

// usersname password | USERS TABLE
// organisations | ORGANISATION TABLE
// boards TABLE | BOARDS TABLE
// issues TABLE | ISSUES TABLE

let USER_ID = 1;
let ORGANISATION_ID = 1;
let BOARD_ID = 1;
let ISSUE_ID = 1;

const USERS = [];
const ORGANISATIONS = [];
const BOARDS = [];
const ISSUES = [];



app.use(express.json());

// CREATE endpoints

app.post("/signup",(req,res)=>{ 

    const username = req.body.username;
    const password = req.body.password;

    const userExists = USERS.find(user => user.username == username);

    if(userExists){
        res.status(404).json({
            message : "user with same username already exists"
        });
        return;
    }

    USERS.push({
        username,
        password,
        id:USER_ID++
    });

    res.status(200).json({
        message:"you have signed up sucessfully"
    });

});

app.post("/signin",(req,res)=>{

    const username = req.body.username;
    const password = req.body.password;

    const userExists = USERS.find(user => user.username == username && user.password == password);

    if(!userExists){
        res.status(404).json({
            message:"either user has not signedup or credentials are incorrect"
        });
        return;
    }

    const secretKey = "trelloApp@123";

    const token = jwt.sign({
        userId: userExists.id
    },`${secretKey}`);

    res.json({
        token
    });

});

app.post("/orgnasition",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const title = req.body.title;
    const description = req.body.description;

    ORGANISATIONS.push({
        id:ORGANISATION_ID++,
        title,
        description,
        admin:userId,
        members:[userId]
    });

    res.status(200).json({
        message:"organisation created sucessfully",
        id:ORGANISATION_ID - 1
    });

});

app.post("/add-member-to-organisation",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const organisationId = req.body.organisationId;
    const memberUserUsername = req.body.username;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation || organisation.admin !== userId){
        res.status(404).json({
            message:"either the org doesn't exist or you're not the admin"
        });
        return;
    }

    const member = USERS.find(user => user.username == memberUserUsername);

    if(!member){
        res.status(404).json({
            message:"user not found"
        });
        return;
    }

    organisation.members.push(member.id);

    res.status(200).json({
        message:"member added sucessfully"
    });

});

app.post("/board",authMiddleware,(req,res)=>{

    const title = req.body.title;
    const userId = req.userId;
    const organisationId = req.body.organisationId;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation || organisation.admin !== userId){
        res.status(404).json({
            message:"either the org doesn't exist or you're not the admin"
        });
        return;
    }

    BOARDS.push({
        id:BOARD_ID++,
        title,
        orgId:organisationId,
        issues:[]
    })

    res.status(200).json({
        message:"board has been created sucessfully",
        id:BOARD_ID - 1
    });

});

app.post("/issue",authMiddleware,(req,res)=>{

    let userId = req.userId;
    let boardId = req.body.boardId;
    let description = req.body.description;

    const board = BOARDS.find(board => board.id == boardId);

    if(!board){
        res.status(404).json({
            message:"the board doesn't exist"
        });
        return;
    }

    const organisation = ORGANISATIONS.find(org => org.id == board.orgId);

    const orgMember = organisation.members.includes(userId);

    if(!orgMember){
        res.status(404).json({
            message:"only a member of the org can create an issue"
        });
        return;
    }

    // board.issues.push({
    //     id:ISSUE_ID++,
    //     description,
    //     status:"up next",
    //     boardId:boardId,
    //     createdBy:userId
    // });

    ISSUES.push({
        id: ISSUE_ID++,
        description,
        status: "up next",
        boardId: boardId,
        createdBy: userId
    });

    res.status(200).json({
        message:"an issue has been created",
        id:ISSUE_ID - 1
    });
});


// READ endpoints

app.get("/organisation",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const organisationId = req.body.organisationId;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation){
        res.status(404).json({
            message:"org doesn't exist"
        });
        return;
    }

    const isMember = organisation.members.includes(userId);

    if(!isMember){
        res.status(404).json({
            message:"you're not a member of this org"
        });
        return;
    }

    res.status(200).json(organisation);

});

app.get("/members",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const organisationId = req.body.organisationId;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation){
        res.status(404).json({
            message:"org doesn't exist"
        });
        return;
    }

    if(organisation.admin !== userId){
        res.status(404).json({
            message:"you're not an admin of this org"
        });
        return;
    }

    res.status(200).json(organisation.members);
});

app.get("/boards",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const organisationId = req.body.organisationId;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation){
        res.status(404).json({
            message:"org doesn't exist"
        });
        return;
    }

    const isMember = organisation.members.includes(userId);

    if(!isMember){
        res.status(404).json({
            message:"to access boards you need to be the part of the org"
        });
        return;
    }

    const boards = BOARDS.filter(board => board.orgId == organisationId);

    res.status(200).json(boards);

});

app.get("/issues",authMiddleware,(req,res)=>{
    
    const userId = req.userId;
    const boardId = req.body.boardId;

    const board = BOARDS.find(board => board.id == boardId);

    if(!board){
        res.status(404).json({
            message:"the board doesn't exist"
        });
        return;
    }

    const organisation = ORGANISATIONS.find(org => org.id == board.orgId);

    const orgMember = organisation.members.includes(userId);

    if(!orgMember){
        res.status(404).json({
            message:"only a member of the org can create an issue"
        });
        return;
    }

    const issues = ISSUES.filter(issues => issues.boardId == boardId);

    res.status(200).json(issues);
});


// UPDATE endpoints

app.put("/issues",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const issueId = req.body.issueId;
    const updatedStatus = req.body.updatedStatus;

    const issue = ISSUES.find(issue => issue.id == issueId);

    if(!issue){
        return res.status(404).json({
            message:"issue doesn't exist"
        });
    }

    const board = BOARDS.find(board => board.id == issue.boardId);

    if(!board){
        return res.status(404).json({
            message:"board doesn't exist"
        });
    }

    const organisation = ORGANISATIONS.find(org => org.id == board.orgId);

    if(!organisation){
        return res.status(404).json({
            message:"organisation doesn't exist"
        });
    }

    const isMember = organisation.members.find(memberId => memberId == userId);

    if(!isMember){
        res.status(404).json({
            message:"not a member"
        });
        return;
    }

    const validStatuses = [
        "up next",
        "in progress",
        "completed"
    ];

    if(!validStatuses.includes(updatedStatus)){
        return res.status(400).json({
            message:"invalid status"
        });
    }    

    issue.status = updatedStatus;

    res.status(200).json({
        message:"issue updated sucessfully"
    });

});


// DELETE endpoints

app.delete("/members",authMiddleware,(req,res)=>{

    const userId = req.userId;
    const memberId =req.body.memberId;
    const organisationId = req.body.organisationId;

    const organisation = ORGANISATIONS.find(org => org.id == organisationId);

    if(!organisation){
        res.status(404).json({
            message:"org doesn't exist"
        });
        return;
    }

    if(organisation.admin != userId){
        res.status(404).json({
            message:"you must be an admin to delete a memeber"
        });
        return;
    }

    if(memberId == organisation.admin){
        return res.status(400).json({
            message:"cannot remove organisation admin"
        });
    }

    organisation.members = organisation.members.filter(member_Id => member_Id !== Number(memberId));

    res.status(200).json({
        message:"member deleted sucessfully"
    });
    
});

app.delete("/issues",authMiddleware,(req,res)=>{
    
    const userId = req.userId;
    const issueId = req.body.issueId;

    const issue = ISSUES.find(issue => issue.id == issueId);

    if(!issue){
        res.status(404).json({
            message:"issue doesn't exist"
        });
        return;
    }

    const board = BOARDS.find(board => board.id == issue.boardId);

    if(!board){
        res.status(404).json({
            message:"board doesn't exist"
        });
        return;
    }

    const organisation = ORGANISATIONS.find(org => org.id == board.orgId);

    if(!organisation){
        res.status(404).json({
            message:"org doesn't exist"
        });
        return;
    }

    const isMember = organisation.members.includes(userId);

    if(!isMember){
        res.status(404).json({
            message:"memeber needs be part of the org to delete an issue"
        });
        return;
    }

    const issueIndex = ISSUES.findIndex(
        issue => issue.id == issueId
    );

    // ISSUES = ISSUES.filter(issue_Id => issue_Id !== issueId);
    ISSUES.splice(issueIndex, 1);

    res.status(200).json({
        message:"issue deleted sucessfully"
    });
    
});


app.listen(5000,()=>{
    console.log("listning at port 5000");
});