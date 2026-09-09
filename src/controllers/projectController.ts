import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { AuthRequest } from "../types/auth";
import type {
  AddProjectMemberInput,
  ProjectInput,
  ProjectUpdateInput,
  UpdateProjectMemberRoleInput,
} from "./../schemas/project";
import { projectService } from "./../services/projectService";

export async function createProject(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  body: ProjectInput,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }
    const project = await projectService.create(body, req.user.id);
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
}

export async function getProjects(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }
    const projects = await projectService.getProjects(req.user.id);
    return res.status(200).json({ projects });
  } catch (err) {
    next(err);
  }
}

export async function getProjectById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }
    const project = await projectService.getProjectById(req.user.id, params.id);
    res.status(200).json({ project });
  } catch (err) {
    next(err);
  }
}

export async function updateProjectById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
  body: ProjectUpdateInput,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }

    const project = await projectService.updateProjectById(
      req.user.id,
      params.id,
      body,
    );
    res.status(200).json({ project });
  } catch (err) {
    next(err);
  }
}

export async function deleteProjectById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
) {
  if (!req.user) {
    throw new UnauthorizedError("Missing auth context");
  }

  await projectService.deleteProjectById(req.user.id, params.id);
  res.sendStatus(204);
}

export async function addProjectMembers(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string },
  body: AddProjectMemberInput,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }

    const members = await projectService.addProjectMembers(
      params.id,
      req.user.id,
      body,
    );
    res.status(201).json({ members });
  } catch (err) {
    next(err);
  }
}

export async function deleteProjectMember(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string; userId: string },
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }

    await projectService.deleteProjectMember(
      params.id,
      params.userId,
      req.user.id,
    );

    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
}

export async function updateProjectMemberRole(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { id: string; userId: string },
  body: UpdateProjectMemberRoleInput,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }

    const updatedMember = await projectService.updateMemberRole(
      params.id,
      params.userId,
      req.user.id,
      body.role,
    );
    res.status(200).json({ updatedMember });
  } catch (err) {
    next(err);
  }
}
