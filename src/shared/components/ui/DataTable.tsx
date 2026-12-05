import React, { useState, useMemo } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'
import { Button } from './button'
import { Input } from './input'
import { ChevronLeft, ChevronRight, Search, ArrowUp, ArrowDown, ArrowUpDown, FileX } from 'lucide-react'

export interface ColumnDef<T> {
  header: string
  accessorKey?: string
  cell?: (row: T) => React.ReactNode
  sortable?: boolean
}

interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  searchPlaceholder?: string
  searchableKey?: keyof T
  pageSize?: number
  pageSizeOptions?: number[]
  hideSearch?: boolean
}

function getNestedValue(obj: unknown, path: string): unknown {
  if (!path || typeof obj !== 'object' || obj === null) return undefined
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) {
      return (acc as Record<string, unknown>)[part]
    }
    return undefined
  }, obj)
}

function getSortableValue(row: unknown, accessorKey?: string): string {
  if (!accessorKey) return ''
  const val = getNestedValue(row, accessorKey)
  if (val === null || val === undefined) return ''
  return String(val).toLowerCase()
}

function deepContains(value: unknown, lower: string): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).toLowerCase().includes(lower)
  }
  if (Array.isArray(value)) {
    return value.some(v => deepContains(v, lower))
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(v => deepContains(v, lower))
  }
  return false
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Buscar...',
  searchableKey,
  pageSize = 10,
  pageSizeOptions = [10, 25, 50],
  hideSearch = false,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSizeState, setPageSizeState] = useState(pageSize)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const filteredData = useMemo(() => {
    if (hideSearch || !searchTerm) return data
    const lowerSearch = searchTerm.toLowerCase()
    return data.filter(item => {
      if (searchableKey) {
        const val = String((item as Record<string, unknown>)[searchableKey as string] || '').toLowerCase()
        return val.includes(lowerSearch)
      }
      return deepContains(item, lowerSearch)
    })
  }, [data, searchTerm, searchableKey, hideSearch])

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData
    const sorted = [...filteredData].sort((a, b) => {
      const aVal = getSortableValue(a, sortKey)
      const bVal = getSortableValue(b, sortKey)
      const aNum = Number(aVal)
      const bNum = Number(bVal)
      const isNumeric = !isNaN(aNum) && !isNaN(bNum) && aVal !== '' && bVal !== ''
      if (isNumeric) {
        return sortDir === 'asc' ? aNum - bNum : bNum - aNum
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [filteredData, sortKey, sortDir])

  React.useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, pageSizeState, filteredData])

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSizeState))
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSizeState
    return sortedData.slice(start, start + pageSizeState)
  }, [sortedData, currentPage, pageSizeState])

  const handleSort = (accessorKey?: string, sortable?: boolean) => {
    if (sortable === false || !accessorKey) return
    if (sortKey === accessorKey) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(accessorKey)
      setSortDir('asc')
    }
  }

  const getAriaSort = (accessorKey?: string): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== accessorKey) return 'none'
    return sortDir === 'asc' ? 'ascending' : 'descending'
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        {!hideSearch ? (
          <div className="flex items-center relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
            <Input placeholder={searchPlaceholder} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 min-h-11 bg-white border-slate-200 rounded-lg" aria-label={searchPlaceholder} />
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <label htmlFor="pageSizeSelect" className="text-[12px] font-medium text-slate-600 whitespace-nowrap">Filas por página:</label>
          <select id="pageSizeSelect" value={pageSizeState} onChange={e => setPageSizeState(Number(e.target.value))} className="min-h-11 border border-slate-200 rounded-lg px-3 text-[13px] bg-white focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] outline-none">
            {pageSizeOptions.map(opt => (<option key={opt} value={opt}>{opt}</option>))}
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b border-slate-200">
                {columns.map((col, index) => {
                  const isSortable = col.sortable !== false && !!col.accessorKey
                  return (
                    <TableHead key={index} className={`whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-600 py-3.5 px-4 ${isSortable ? 'cursor-pointer select-none hover:text-slate-900' : ''}`} aria-sort={col.accessorKey ? getAriaSort(col.accessorKey) : undefined} onClick={() => handleSort(col.accessorKey, col.sortable)}>
                      <div className="flex items-center gap-1.5"><span>{col.header}</span>{isSortable && (<span className="text-slate-400">{sortKey === col.accessorKey ? (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : (<ArrowUpDown size={12} className="opacity-40" />)}</span>)}</div>
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow><TableCell colSpan={columns.length} className="h-32 text-center"><div className="flex flex-col items-center justify-center py-8 text-slate-500"><div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3"><FileX size={20} className="text-slate-400" aria-hidden="true" /></div><p className="text-[13px] font-medium text-slate-700">Sin resultados</p><p className="text-[12px] text-slate-500 mt-1 max-w-72">No se encontraron registros con los filtros actuales. Intenta ajustar la búsqueda o los filtros de fecha.</p></div></TableCell></TableRow>
              ) : (
                paginatedData.map((row, rowIndex) => (<TableRow key={String((row as Record<string, unknown>).id ?? rowIndex)} className="hover:bg-slate-50/70 border-b border-slate-100 last:border-0">{columns.map((col, colIndex) => (<TableCell key={colIndex} className="py-3.5 px-4">{col.cell ? col.cell(row) : col.accessorKey ? String(getNestedValue(row, col.accessorKey) ?? '') : null}</TableCell>))}</TableRow>))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-slate-600 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
        <div className="text-[12px] font-medium">Mostrando {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSizeState + 1} a {Math.min(sortedData.length, currentPage * pageSizeState)} de {sortedData.length} registros</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} aria-label="Página anterior" className="min-h-10 min-w-10 rounded-lg bg-white"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="font-medium px-3 py-2 bg-white rounded-lg border border-slate-200 text-[12px] shadow-sm">{currentPage} / {totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} aria-label="Página siguiente" className="min-h-10 min-w-10 rounded-lg bg-white"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  )
}
