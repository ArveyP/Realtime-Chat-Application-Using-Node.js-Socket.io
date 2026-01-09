const socket = io()

const usersList = document.getElementById('users-list')
const messages = document.getElementById('messages')
const chatTitle = document.getElementById('chat-title')
const messageForm = document.getElementById('message-form')
const messageInput = document.getElementById('message-input')
const broadcastBtn = document.getElementById('broadcast-btn')
const imageBtn = document.getElementById('image-btn')
const imageInput = document.getElementById('image-input')

let selectedUser = null
let selectedUserName = null

const publicChat = []
const privateChats = {}
const notifications = {}

const name = prompt("Enter your name:")
socket.emit('new-user', name)

/*BROADCAST MODE*/
broadcastBtn.onclick = () => {
  selectedUser = null
  selectedUserName = null
  chatTitle.innerText = "🌐 Public Broadcast"
  render(publicChat)
}

/*IMAGE BUTTON*/
imageBtn.onclick = () => imageInput.click()

imageInput.onchange = () => {
  const file = imageInput.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    const img = reader.result
    const payload = { u: name, img, t: time() }

    if (selectedUser) {
      if (!privateChats[selectedUser]) privateChats[selectedUser] = []
      privateChats[selectedUser].push(payload)

      socket.emit('private-image', {
        to: selectedUser,
        image: img
      })

      render(privateChats[selectedUser])
    } else {
      publicChat.push(payload)
      socket.emit('broadcast-image', img)
      render(publicChat)
    }
  }

  reader.readAsDataURL(file)
  imageInput.value = ''
}

/*ONLINE USERS*/
socket.on('online-users', users => {
  usersList.innerHTML = ''
  for (const id in users) {
    if (id === socket.id) continue

    const li = document.createElement('li')
    li.innerText = users[id]
    li.dataset.user = users[id]

    const dot = document.createElement('span')
    dot.className = 'notify'
    dot.id = `notify-${id}`
    li.appendChild(dot)

    li.onclick = () => openPrivate(id, users[id])
    usersList.append(li)
  }
})

/*PRIVATE CHAT*/
function openPrivate(id, userName) {
  selectedUser = id
  selectedUserName = userName
  chatTitle.innerText = `🔐 Private: You ↔ ${userName}`

  if (!privateChats[id]) privateChats[id] = []

  const dot = document.getElementById(`notify-${id}`)
  if (dot) dot.style.display = 'none'

  render(privateChats[id])
}

/*SEND TEXT*/
messageForm.onsubmit = e => {
  e.preventDefault()
  if (!messageInput.value.trim()) return

  const payload = {
    u: name,
    m: messageInput.value,
    t: time()
  }

  if (selectedUser) {
    privateChats[selectedUser].push(payload)

    socket.emit('private-message', {
      to: selectedUser,
      message: messageInput.value
    })

    render(privateChats[selectedUser])
  } else {
    publicChat.push(payload)
    socket.emit('send-chat-message', messageInput.value)
    render(publicChat)
  }

  messageInput.value = ''
}

/*RECEIVE BROADCAST TEXT*/
socket.on('chat-message', data => {
  publicChat.push({
    u: data.name,
    m: data.message,
    t: data.time
  })

  if (!selectedUser) render(publicChat)
})

/*RECEIVE PRIVATE TEXT*/
socket.on('private-message', data => {
  if (!privateChats[data.fromId]) privateChats[data.fromId] = []

  privateChats[data.fromId].push({
    u: data.from,
    m: data.message,
    t: data.time
  })

  if (selectedUser !== data.fromId) {
    const dot = document.getElementById(`notify-${data.fromId}`)
    if (dot) dot.style.display = 'block'
  } else {
    render(privateChats[data.fromId])
  }
})

/*RECEIVE BROADCAST IMAGE*/
socket.on('broadcast-image', data => {
  publicChat.push({
    u: data.name,
    img: data.image,
    t: data.time
  })

  if (!selectedUser) render(publicChat)
})

/*RECEIVE PRIVATE IMAGE*/
socket.on('private-image', data => {
  if (!privateChats[data.fromId]) privateChats[data.fromId] = []

  privateChats[data.fromId].push({
    u: data.from,
    img: data.image,
    t: data.time
  })

  if (selectedUser !== data.fromId) {
    const dot = document.getElementById(`notify-${data.fromId}`)
    if (dot) dot.style.display = 'block'
  } else {
    render(privateChats[data.fromId])
  }
})

/*RENDER (AVATAR SAFE)*/
function render(arr) {
  messages.innerHTML = ''

  arr.forEach(x => {
    const d = document.createElement('div')
    const isSelf = x.u === name

    d.className = `msg ${isSelf ? 'self' : 'other'}`
    d.dataset.sender = x.u  

    if (x.img) {
      d.innerHTML = `
        <div class="msg-content">
          <img src="${x.img}" width="160">
          <span class="time">${x.t}</span>
        </div>
      `
    } else {
      d.innerHTML = `
        <div class="msg-content">
          ${x.m}
          <span class="time">${x.t}</span>
        </div>
      `
    }

    messages.append(d)
  })
}

function time() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  })
}
