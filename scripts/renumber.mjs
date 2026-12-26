// Gives every card in a list (a group or a flat category) an id unique within that list,
// 1, 2, 3… in file order, hidden cards included, and a `number`: its position among the
// visible cards, shown in the app; hidden ones (`isActive: false`) get no number.
// Run after adding or hiding words: npm run renumber
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve('src/jsons/en')
const files = [
    ...fs.readdirSync(dir).filter(file => file.endsWith('.json')),
    ...fs.readdirSync(path.join(dir, 'weeks')).map(file => `weeks/${file}`),
]

let total = 0
for (const file of files) {
    const full = path.join(dir, file)
    const data = JSON.parse(fs.readFileSync(full, 'utf8'))
    // A category is an array of words, an array of groups, or { description, items }
    const lists = Array.isArray(data) ? (data[0]?.items ? data.map(group => group.items) : [data]) : [data.items]
    for (const list of lists) {
        let number = 1
        list.forEach((card, index) => {
            const { id, number: oldNumber, ...rest } = card
            list[index] = {
                id: index + 1,
                ...(card.isActive === false ? {} : { number: number++ }),
                ...rest,
            }
        })
        total += list.length
    }
    fs.writeFileSync(full, JSON.stringify(data, null, 4) + '\n')
}
console.log(`Renumbered ${total} cards in ${files.length} files`)
