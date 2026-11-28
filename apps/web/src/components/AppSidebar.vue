<script setup lang="ts">
import type { SidebarProps } from '@/components/ui/sidebar'
import type { LucideIcon } from 'lucide-vue-next'

import {
  Building2,
  LayoutDashboard,
  ScanSearch,
  Users,
} from 'lucide-vue-next'
import NavUser from '@/components/NavUser.vue'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'

const props = withDefaults(defineProps<SidebarProps & {
  currentPath?: string
  userName?: string
  userEmail?: string
}>(), {
  collapsible: 'icon',
})

interface NavItem {
  title: string
  url: string
  icon: LucideIcon
}

const groups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Workspace',
    items: [
      { title: 'Overview', url: '/', icon: LayoutDashboard },
      { title: 'Direktori Bisnis', url: '/businesses', icon: Building2 },
      { title: 'Leads', url: '/leads', icon: Users },
    ],
  },
  {
    label: 'Automation',
    items: [
      { title: 'Scraping Jobs', url: '/jobs', icon: ScanSearch },
    ],
  },
]
</script>

<template>
  <Sidebar v-bind="props">
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" as-child>
            <a href="/">
              <div class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                <ScanSearch class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-medium">GMaps Leads</span>
                <span class="truncate text-xs">Lead generator</span>
              </div>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup v-for="group in groups" :key="group.label">
        <SidebarGroupLabel>{{ group.label }}</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem v-for="item in group.items" :key="item.title">
            <SidebarMenuButton as-child :is-active="currentPath === item.url" :tooltip="item.title">
              <a :href="item.url">
                <component :is="item.icon" />
                <span>{{ item.title }}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter>
      <NavUser :user="{ name: userName ?? userEmail ?? '', email: userEmail ?? '' }" />
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>
