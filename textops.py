"""Operational transforms for the shared note.

An operation is a list: positive int = keep that many units, negative int =
delete that many, string = insert. Lengths are UTF-16 units so that they agree
with JavaScript strings. web/js/textops.js is the same algorithm.
"""


def units(s):
    return len(s.encode("utf-16-le", "surrogatepass")) // 2


def _add(ops, op):
    if op == 0 or op == "":
        return
    if ops and isinstance(op, str) and isinstance(ops[-1], str):
        ops[-1] += op
    elif ops and isinstance(op, int) and isinstance(ops[-1], int) and (op > 0) == (ops[-1] > 0):
        ops[-1] += op
    elif ops and isinstance(op, str) and isinstance(ops[-1], int) and ops[-1] < 0:
        # Insert always sits before delete, so equal edits have one spelling.
        if len(ops) > 1 and isinstance(ops[-2], str):
            ops[-2] += op
        else:
            ops.insert(-1, op)
    else:
        ops.append(op)


def valid(ops):
    return isinstance(ops, list) and len(ops) < 20000 and all(
        isinstance(o, str) or (isinstance(o, int) and not isinstance(o, bool)) for o in ops)


def base_length(ops):
    return sum(abs(o) for o in ops if isinstance(o, int))


def apply(text, ops):
    raw = text.encode("utf-16-le", "surrogatepass")
    if base_length(ops) * 2 != len(raw):
        raise ValueError("operation does not fit the document")
    out, i = [], 0
    for o in ops:
        if isinstance(o, str):
            out.append(o.encode("utf-16-le", "surrogatepass"))
        else:
            n = abs(o) * 2
            if o > 0:
                out.append(raw[i:i + n])
            i += n
    return b"".join(out).decode("utf-16-le", "surrogatepass")


def transform(a, b):
    """Return (a2, b2) so that a then b2 equals b then a2. a wins ties."""
    if base_length(a) != base_length(b):
        raise ValueError("operations start from different documents")
    a2, b2 = [], []
    ia, ib = iter(a), iter(b)
    x, y = next(ia, None), next(ib, None)
    while x is not None or y is not None:
        if isinstance(x, str):
            _add(a2, x)
            _add(b2, units(x))
            x = next(ia, None)
            continue
        if isinstance(y, str):
            _add(a2, units(y))
            _add(b2, y)
            y = next(ib, None)
            continue
        n = min(abs(x), abs(y))
        if x > 0 and y > 0:
            _add(a2, n)
            _add(b2, n)
        elif x < 0 < y:
            _add(a2, -n)
        elif x > 0 > y:
            _add(b2, -n)
        x = (x - n if x > 0 else x + n) or next(ia, None)
        y = (y - n if y > 0 else y + n) or next(ib, None)
    return a2, b2
