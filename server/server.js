require('dotenv').config()

const mongoose = require('mongoose')
const app = require('./app')

const PORT = process.env.PORT || 5000
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/oralvis_dev'

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected')
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))
  })
  .catch(err => console.error('MongoDB connection error:', err))

// require('dotenv').config()
// const mongoose = require('mongoose')
// const app = require('./app')

// const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/oralvis_dev'

// mongoose.connect(MONGO_URI)
//   .then(() => {
//     console.log('✅ MongoDB connected')
//   })
//   .catch(err => console.error('MongoDB connection error:', err))

// module.exports = app