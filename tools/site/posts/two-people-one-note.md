title: How two people can type in one note without losing a word
description: What happens when two people edit the same text at the same moment, explained with a shopping list, and how SajiloCloud's shared note keeps both edits.
date: 2027-01-01
cloth: text
answer: SajiloCloud's shared note uses operational transformation. Each device sends what changed, such as "skip 5 letters, insert rice", and not the whole text. The server puts the changes in one order and adjusts each one for the changes that came before it, so every device ends with the same text and nobody's words are lost.

The note says `milk, eggs`. You add `rice, ` at the front. At the same moment your sister adds `, tea` at the end.

The easy way to build this is for each phone to send its whole note whenever it changes. Yours says `rice, milk, eggs`. Hers says `milk, eggs, tea`. Whoever arrives second wins, and you come home without rice. The first version of SajiloCloud worked like that.

## Send the change, not the page

Now each phone sends only what it did. Yours says: insert `rice, ` at position 0. Hers says: skip 10 letters, insert `, tea`.

Your change reaches the server first, and the note becomes `rice, milk, eggs`. Then hers arrives, and there's a problem. She counted 10 letters in a note that didn't have your rice in it. Followed literally, her tea lands in the middle of a word.

So the server adjusts it. Six letters were added before her position, so skip 10 becomes skip 16. Her tea goes at the end, where she meant it.

That adjustment is the whole idea. It's called operational transformation, and it has been around since 1989.

## The awkward cases

What if you both type at exactly the same spot? Neither order is wrong. Everyone just has to agree, so the change that reached the server first goes first, on every screen.

What if one person deletes a sentence while another is typing in it? The sentence goes and the new words stay.

What if the connection drops halfway? Your device keeps the note on screen. When it reconnects and finds the shared note has changed, it offers you a copy of your version and lets you choose.

## Checking something that only breaks sometimes

Bugs in this kind of code hide for months. So while building it, we had a script invent random notes and random edits, apply them in both orders, and compare. It ran twenty thousand rounds in Python and twenty thousand in JavaScript, and both sides ended up with the same text every time.

If you ever get a wrong shopping list, it was your sister.
