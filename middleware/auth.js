const jwt = require("jsonwebtoken");

function authMiddleware(req,res,next){

    const token = req.headers.token;

    if(!token){
        res.status(411).json({
            message:"user not logged in"
        });
        return;
    }

    const secretKey = "trelloApp@123"

    const decode = jwt.verify(
        token, secretKey
    );

    const userId = decode.userId;

    if(userId){
        req.userId = userId;
        next();
    }

    res.status(411).json({
        message:"token was incorrect"
    });

    
}

module.exports = authMiddleware;