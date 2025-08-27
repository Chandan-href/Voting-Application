const express = require("express");
const router = express.Router();
const Candidate = require("../models/candidate");
const User = require("../models/user");
const { jwtAuthMiddleware, genrateToken } = require("../jwt");

const checkAdminRole = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (user.role === "admin") {
      return true;
    }
  } catch (err) {
    return false;
  }
};

//POST method to add a candidate in db
router.post("/", jwtAuthMiddleware, async (req, res) => {
  try {
    if (!(await checkAdminRole(req.user.id)))
      return res.status(403).json({ message: "user does not have admin role" });

    const data = req.body; //Assuming the request body conatins the Candidate data

    //Create a new Candidate document using the mongoose model
    const newCandidate = new Candidate(data);

    //save the new Candidate to database
    const response = await newCandidate.save();
    console.log("data Saved");

    res.status(200).json({ response: response });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// put route to change the given data  Candidate
router.put("/:candidateId", jwtAuthMiddleware, async (req, res) => {
  try {
    if (!checkAdminRole(req.user.id))
      return res.status(403).json({ message: "user does not have admin role" });

    const candidateId = req.params.candidateId; //extract the id from the URL parameter
    const updatedCandidateData = req.body; //updated data for the person

    const response = await Candidate.findByIdAndUpdate(
      candidateId,
      updatedCandidateData,
      {
        new: true, //Ruturn the updated document
        runValidators: true, //Run Mongoose Validation
      }
    );

    if (!response) {
      return res.status(404).json({ error: "candidate NOt Found" });
    }

    console.log(" Candidate data Updated");
    res.status(200).json(response);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.delete("/:candidateId", jwtAuthMiddleware, async (req, res) => {
  try {
    if (!checkAdminRole(req.user.id))
      return res.status(403).json({ message: "user does not have admin role" });

    const candidateId = req.params.candidateId; //extract the id from the URL parameter

    const response = await Candidate.findByIdAndDelete(candidateId);

    if (!response) {
      return res.status(404).json({ error: "candidate NOt Found" });
    }

    console.log(" Candidate data Deleted");
    res.status(200).json(response);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});



// let's start voting
router.post('/vote/:candidateId', jwtAuthMiddleware, async(req, res) => {
  //no admin can vote
  //user can vote only once

  candidateId = req.params.candidateId;
  userId = req.user.id;

  try {
    //Find the Candidate document with the specified candidateid
    const candidate = await Candidate.findById(candidateId);
    if(!candidate) {
      return res.status(404).json({message: "Candidate not Found"});
    }

    const user = await User.findById(userId);
    if(!user) {
      return res.status(404).json({message: 'user not Found'});
    }

    if(user.isVoted) {
      return res.status(400).json({message: 'You have already voterd'});
    }

    if(user.role === 'admin') {
      return res.status(403).json({message: 'admin is not allowed'});

    }

    //update the candidate document to record   the vote
    candidate.votes.push({user: userId});
    candidate.voteCount++;
    await candidate.save();

    //update the user document
    user.isVoted = true;
    await user.save();
    
    res.status(200).json({message: 'vote recorded successfully' });
  }
  catch(err) {
    console.log(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});




//vote count
router.get('/vote/count', async(req, res) => {
  try {
    //Find all candidate and sort them by voteCount in descending order
    const candidate = await Candidate.find().sort({voteCount: 'desc'});

    //Map the candidate to only return their name and voteCount
    const vodeRecord = candidate.map((data)=> {
      return {
        party: data.party,
        count: data.voteCount
      }
    });

    return res.status(200).json(vodeRecord);
  }
  catch(err) {
    console.log(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


// Get List of all candidates with only name and party fields
router.get('/', async (req, res) => {
    try {
        // Find all candidates and select only the name and party fields, excluding _id
        const candidates = await Candidate.find({}, 'name party -_id');

        // Return the list of candidates
        res.status(200).json(candidates);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = router;
