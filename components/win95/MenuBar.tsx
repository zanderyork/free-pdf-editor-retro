'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

export interface MenuItem {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  separator?: boolean;
  onClick?: () => void;
}

export interface MenuGroup {
  label: string;
  items: MenuItem[];
}

interface MenuBarProps {
  menus: MenuGroup[];
}

export default function MenuBar({ menus }: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const handleClose = useCallback(() => {
    setOpenMenu(null);
  }, []);

  useEffect(() => {
    if (openMenu === null) return;
    const handler = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        handleClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openMenu, handleClose]);

  return (
    <div className="w95-menubar" ref={barRef}>
      {menus.map((menu, i) => (
        <div
          key={menu.label}
          className="w95-menu-item"
          onClick={() => setOpenMenu(openMenu === i ? null : i)}
          onMouseEnter={() => openMenu !== null && setOpenMenu(i)}
        >
          {menu.label}
          {openMenu === i && (
            <div className="w95-dropdown">
              {menu.items.map((item, j) =>
                item.separator ? (
                  <div key={j} className="w95-dropdown-separator" />
                ) : (
                  <div
                    key={j}
                    className="w95-dropdown-item"
                    data-disabled={item.disabled || undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!item.disabled && item.onClick) {
                        item.onClick();
                        handleClose();
                      }
                    }}
                  >
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <span style={{ marginLeft: 24, color: item.disabled ? 'var(--w95-dark)' : 'inherit' }}>
                        {item.shortcut}
                      </span>
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
