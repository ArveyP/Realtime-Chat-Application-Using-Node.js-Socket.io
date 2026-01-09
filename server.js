const express = require('express')
const app = express()
const http = require('http')
const server = http.createServer(app)
const io = require('socket.io')(server)

app.use(express.static('public'))

server.listen(3000, '0.0.0.0', () => {
  console.log('Server running on port 3000')
})

const users = {}

io.on('connection', socket => {

  socket.on('new-user', name => {
    users[socket.id] = name
    io.emit('online-users', users)
  })

  /* BROADCAST TEXT*/
  socket.on('send-chat-message', message => {
    socket.broadcast.emit('chat-message', {
      name: users[socket.id],
      message,
      time: time()
    })
  })

  /*PRIVATE TEXT */
  socket.on('private-message', data => {
    io.to(data.to).emit('private-message', {
      fromId: socket.id,
      from: users[socket.id],
      message: data.message,
      time: time()
    })
  })

  /*BROADCAST IMAGE*/
  socket.on('broadcast-image', image => {
    socket.broadcast.emit('broadcast-image', {
      name: users[socket.id],
      image,
      time: time()
    })
  })

  /*PRIVATE IMAGE */
  socket.on('private-image', data => {
    io.to(data.to).emit('private-image', {
      fromId: socket.id,
      from: users[socket.id],
      image: data.image,
      time: time()
    })
  })

  socket.on('disconnect', () => {
    delete users[socket.id]
    io.emit('online-users', users)
  })
})

function time () {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  })
}
