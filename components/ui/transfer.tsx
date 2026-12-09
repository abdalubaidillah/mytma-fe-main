"use client"

import { useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Item = {
  key: string
  title: string
  children?: Item[]
}

type TransferProps = {
  dataSource?: Item[]
  value?: string[]
  onChange?: (keys: string[]) => void
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      {text}
    </div>
  )
}

function flattenKeys(items: Item[]): string[] {
  return items.flatMap(i =>
    i.children ? flattenKeys(i.children) : [i.key]
  )
}

function filterTree(items: Item[], q: string): Item[] {
  if (!q) return items

  return items
    .map(item => {
      if (item.children) {
        const children = filterTree(item.children, q)
        if (children.length) return { ...item, children }
      }
      return item.title.toLowerCase().includes(q.toLowerCase())
        ? item
        : null
    })
    .filter(Boolean) as Item[]
}

function TransferItem({
  item,
  checked,
  onToggle,
  level = 0,
}: {
  item: Item
  checked: string[]
  onToggle: (keys: string[], checked: boolean) => void
  level?: number
}) {
  const keys = item.children ? flattenKeys(item.children) : [item.key]

  const allChecked = keys.every(k => checked.includes(k))
  const someChecked = keys.some(k => checked.includes(k))

  return (
    <div style={{ paddingLeft: level * 12 }}>
      <label className="flex items-center gap-2 py-1 cursor-pointer">
        <Checkbox
          checked={allChecked ? true : someChecked ? "indeterminate" : false}
          onCheckedChange={v => onToggle(keys, v === true)}
        />
        <span>{item.title}</span>
      </label>

      {item.children?.map(child => (
        <TransferItem
          key={child.key}
          item={child}
          checked={checked}
          onToggle={onToggle}
          level={level + 1}
        />
      ))}
    </div>
  )
}

function hasAnyKey(item: Item, keys: string[]): boolean {
  if (!item.children) return keys.includes(item.key)
  return item.children.some(child => hasAnyKey(child, keys))
}


export function Transfer({
  dataSource = [],
  value = [],
  onChange = () => { },
}: TransferProps) {
  //   console.log("Transfer props:", {
  //   dataSource,
  //   value,
  //   dataSourceKeys: dataSource.map(i => i.key),
  // })

  const [leftChecked, setLeftChecked] = useState<string[]>([])
  const [rightChecked, setRightChecked] = useState<string[]>([])
  const [leftSearch, setLeftSearch] = useState("")
  const [rightSearch, setRightSearch] = useState("")

  const leftItems = useMemo(
    () => dataSource.filter(item => !hasAnyKey(item, value)),
    [dataSource, value]
  )

  const rightItems = useMemo(
    () => dataSource.filter(item => hasAnyKey(item, value)),
    [dataSource, value]
  )


  const filteredLeft = useMemo(
    () => filterTree(leftItems, leftSearch),
    [leftItems, leftSearch]
  )

  const filteredRight = useMemo(
    () => filterTree(rightItems, rightSearch),
    [rightItems, rightSearch]
  )

  const moveRight = () => {
    if (!leftChecked.length) return
    onChange([...new Set([...value, ...leftChecked])])
    setLeftChecked([])
  }

  const moveLeft = () => {
    if (!rightChecked.length) return
    onChange(value.filter(k => !rightChecked.includes(k)))
    setRightChecked([])
  }

  const leftAllKeys = useMemo(() => flattenKeys(leftItems), [leftItems])
  const rightAllKeys = useMemo(() => flattenKeys(rightItems), [rightItems])

  return (
    <div className="flex gap-2">
      {/* LEFT */}
      <Card className="w-64 p-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!leftAllKeys.length}
          onClick={() =>
            setLeftChecked(
              leftChecked.length === leftAllKeys.length ? [] : leftAllKeys
            )
          }
        >
          {leftChecked.length === leftAllKeys.length
            ? "Deselect all"
            : "Select all"}
        </Button>

        <Input
          placeholder="Search..."
          value={leftSearch}
          onChange={e => setLeftSearch(e.target.value)}
          className="mb-2"
        />

        <ScrollArea className="h-64">
          {!filteredLeft.length ? (
            <EmptyState text="No items" />
          ) : (
            filteredLeft.map(item => (
              <TransferItem
                key={item.key}
                item={item}
                checked={leftChecked}
                onToggle={(keys, checked) =>
                  setLeftChecked(prev =>
                    checked
                      ? Array.from(new Set([...prev, ...keys]))
                      : prev.filter(k => !keys.includes(k))
                  )
                }
              />
            ))
          )}
        </ScrollArea>
      </Card>

      {/* ACTIONS */}
      <div className="flex flex-col justify-center gap-2">
        <Button
          type="button" size="icon" onClick={moveRight} disabled={!leftChecked.length}>
          <ChevronRight />
        </Button>
        <Button type="button" size="icon" onClick={moveLeft} disabled={!rightChecked.length}>
          <ChevronLeft />
        </Button>
      </div>

      {/* RIGHT */}
      <Card className="w-64 p-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!rightAllKeys.length}
          onClick={() =>
            setRightChecked(
              rightChecked.length === rightAllKeys.length ? [] : rightAllKeys
            )
          }
        >
          {rightChecked.length === rightAllKeys.length
            ? "Deselect all"
            : "Select all"}
        </Button>

        <Input
          placeholder="Search..."
          value={rightSearch}
          onChange={e => setRightSearch(e.target.value)}
          className="mb-2"
        />

        <ScrollArea className="h-64">
          {!filteredRight.length ? (
            <EmptyState text="No items" />
          ) : (
            filteredRight.map(item => (
              <TransferItem
                key={item.key}
                item={item}
                checked={rightChecked}
                onToggle={(keys, checked) =>
                  setRightChecked(prev =>
                    checked
                      ? Array.from(new Set([...prev, ...keys]))
                      : prev.filter(k => !keys.includes(k))
                  )
                }
              />
            ))
          )}
        </ScrollArea>
      </Card>
    </div>
  )
}
