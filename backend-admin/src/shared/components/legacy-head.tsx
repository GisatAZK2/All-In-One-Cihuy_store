'use client'

import { Children, isValidElement, useEffect } from 'react'

export function HelmetProvider({ children }: any) { return children }

export function Helmet({ children }: any) {
  useEffect(() => {
    const previousTitle = document.title
    const previousMeta = []
    Children.forEach(children, (child) => {
      if (!isValidElement(child) || typeof child.type !== 'string') return
      if (child.type.toLowerCase() === 'title') {
        document.title = Children.toArray((child.props as any).children).join('')
      }
      if (child.type.toLowerCase() !== 'meta') return
      const { name, property, content } = (child.props || {}) as any
      const selectorAttribute = name ? 'name' : property ? 'property' : null
      const selectorValue = name || property
      if (!selectorAttribute || typeof content !== 'string') return
      const existing = [...document.querySelectorAll('meta')].find((meta) => meta.getAttribute(selectorAttribute) === selectorValue)
      previousMeta.push({ element: existing, attribute: selectorAttribute, value: selectorValue, content: existing?.getAttribute('content') ?? null })
      const element = existing || document.createElement('meta')
      element.setAttribute(selectorAttribute, selectorValue)
      element.setAttribute('content', content)
      if (!existing) document.head.appendChild(element)
    })
    return () => {
      document.title = previousTitle
      for (const item of previousMeta) {
        if (!item.element) {
          document.querySelector(`meta[${item.attribute}="${CSS.escape(item.value)}"]`)?.remove()
        } else if (item.content === null) {
          item.element.removeAttribute('content')
        } else {
          item.element.setAttribute('content', item.content)
        }
      }
    }
  }, [children])
  return null
}