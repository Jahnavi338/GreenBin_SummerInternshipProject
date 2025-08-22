const router = require("express").Router();
const Bin = require("../models/Bin");

// Get all bins
router.get("/", async (req, res) => {
  try {
    const bins = await Bin.find();
    res.json(bins);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add a new bin
router.post("/", async (req, res) => {
  try {
    const bin = new Bin({
      location: req.body.location,
      coordinates: req.body.coordinates,
      fillLevel: req.body.fillLevel,
    });

    const newBin = await bin.save();
    res.status(201).json(newBin);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ✅ Update a bin (accept both PUT and PATCH)
router.put("/:id", async (req, res) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({ message: "Cannot find bin" });
    }

    if (req.body.location !== undefined) bin.location = req.body.location;
    if (req.body.coordinates !== undefined) bin.coordinates = req.body.coordinates;
    if (req.body.fillLevel !== undefined) bin.fillLevel = req.body.fillLevel;

    const updatedBin = await bin.save();
    res.json(updatedBin);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a bin
router.delete("/:id", async (req, res) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({ message: "Cannot find bin" });
    }

    await bin.deleteOne();
    res.json({ message: "Deleted Bin" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
