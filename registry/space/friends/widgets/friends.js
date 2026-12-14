export default (space) => {
  const aside = document.createElement("aside")
  aside.innerHTML = `<h2>friends</h2><ul>${space.friends
    .map((friend) => `<li><a href="https://${friend}">${friend}</a></li>`)
    .join("")}</ul>`
  document.querySelector(".bio").before(aside)
}
